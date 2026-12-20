// Offline perspective renderer. Units in metres. Local Z faces into each display,
// Y points down. (u,v) are survey coordinates in a 960 x 540 reference view.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <memory>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;
using byte_t=unsigned char;
const float PI=3.14159265f, F=830, R=2.45f, TURN=41*PI/180;
float clamp01(float a) { return max(0.f,min(a,1.f)); }
float smooth(float a,float b,float x) {
    float t=clamp01((x-a)/(b-a));
    return t*t*(3-2*t);
}
float mix(float a,float b,float t) { return a+(b-a)*t; }
struct Color {
    float r,g,b;
    Color operator+(Color c) const {return {r+c.r,g+c.g,b+c.b};}
    Color operator*(float n) const {return {r*n,g*n,b*n};}
};
Color mix(Color a,Color b,float t){return a*(1-t)+b*t;}
struct Texture {
    vector<byte_t> bytes;
    Texture(const char* path) : bytes(1920*1080*3) {
        FILE* fp=fopen(path,"rb");
        if(!fp || fread(bytes.data(),1,bytes.size(),fp)!=bytes.size()) exit(2);
        fclose(fp);
    }
    Color at(float u,float v) const {
        float x=max(0.f,min(1918.999f,2*u-.5f)), y=max(0.f,min(1078.999f,2*v-.5f));
        int i=int(x),j=int(y);
        float tx=x-i,ty=y-j;
        const byte_t* a=bytes.data()+3*(i+1920*j);
        const byte_t* b=a+5760;
        return {mix(mix(a[0],a[3],tx),mix(b[0],b[3],tx),ty),
                mix(mix(a[1],a[4],tx),mix(b[1],b[4],tx),ty),
                mix(mix(a[2],a[5],tx),mix(b[2],b[5],tx),ty)};
    }
};
struct Vertex { float x,y,q,u,v; };
struct Point {float x,y,z;};
struct Camera {
    float x,y,z,yaw,f,pitch;
    Vertex project(Point p,float u,float v) const {
        float dx=p.x-x, dz=p.z-z, s=sin(yaw),c=cos(yaw);
        float q=1/max(.01f,dx*s+dz*c);
        return {480+(dx*c-dz*s)*q*f,270+(p.y-y)*q*f+pitch,q,u*q,v*q};
    }
};
Point rotate(Point p,float angle){
    return {p.x*cos(angle)+p.z*sin(angle),p.y,p.z*cos(angle)-p.x*sin(angle)};
}
float rect(float x,float l,float r,float feather) {
    return smooth(l-feather,l,x)*smooth(r+feather,r,x);
}
// Piecewise planes: receding aisles, floor, ceiling, rack fronts, and counters.
// Side edges attach to the same steel mullions for every camera in the ring.
float depth(int stop,float u,float v) {
    float d=4.1f;
    // Keep each rigid object on a single plane. Place the changes of
    // plane in clear space, or along an actual corner in the source view.
    switch(stop) {
        case 0: // return to the entrance
            d=3.46f+.30f*rect(u,270,693,110);
            break;
        case 1: { // counter and reception, backed by shelving
            d=3.44f+.33f*smooth(782,918,u);
            float lip=411-.022f*u;
            d=mix(d,3.39f-.003f*min(56.f,max(0.f,v-lip)),smooth(lip-25,lip+3,v)*smooth(927,888,u));
            break;
        }
        case 2: { // equipment line, end of display on the left
            d=3.48f+.23f*smooth(12,147,u)*smooth(228,150,u);
            d-=.19f*smooth(313,931,u);
            break;
        }
        case 3: // dispenser, walk-in, and shelves
            d=3.5f+.17f*rect(u,260,645,40);
            break;
        case 4: { // chair, drawing table and glazing
            d=3.48f+.18f*smooth(154,360,u);
            float edge=286+max(0.f,u-436)*.138f;
            d=mix(d,3.58f-.0016f*(v-edge),smooth(edge-16,edge+40,v)*smooth(147,228,u));
            break;
        }
        case 5: { // pallet, warehouse return and distant truck
            d=3.5f+.93f*smooth(432,537,u)-.87f*smooth(846,959,u);
            d=mix(d,3.41f,rect(u,145,430,20)*smooth(165,199,v));
            break;
        }
        case 6: { // lines of ranges, island and back wall
            d=min(6.2f,3.35f+2.9f*smooth(134,459,u));
            d=mix(d,3.43f,smooth(478,642,u));
            break;
        }
    }
    d=min(d,928/max(1.f,v-270));
    d=min(d,1060/max(1.f,270-v));
    return mix(3.55f,d,smooth(0,60,min(u,960-u)));
}
struct Frame {
    int w,h;
    float scale;
    vector<byte_t> rgb;
    vector<float> zbuf;
    Frame(int width):w(width),h(width*9/16),scale(width/960.f),rgb(w*h*3),zbuf(w*h,0){}
    void put(int i,Color c) {
        byte_t* p=rgb.data()+3*i;
        p[0]=min(255.f,max(0.f,c.r+.5f));p[1]=min(255.f,max(0.f,c.g+.5f));p[2]=min(255.f,max(0.f,c.b+.5f));
    }
    Color get(int i) {
        auto p=rgb.data()+3*i;
        return {float(p[0]),float(p[1]),float(p[2])};
    }
    void triangle(Vertex a,Vertex b,Vertex c,const Texture& tex) {
        float bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
        float det=bx*cy-by*cx;
        if(abs(det)<1e-7f) return;
        int xl=max(0,int(min(a.x,min(b.x,c.x)))), xr=min(w-1,int(max(a.x,max(b.x,c.x))));
        int yl=max(0,int(min(a.y,min(b.y,c.y)))), yr=min(h-1,int(max(a.y,max(b.y,c.y))));
        bx/=det;by/=det;cx/=det;cy/=det;
        for(int y=yl;y<=yr;y++){
            float dy=y+.5f-a.y;
            for(int x=xl;x<=xr;x++){
                float dx=x+.5f-a.x;
                float s=dx*cy-dy*cx,t=dy*bx-dx*by,r=1-s-t;
                if(min(s,min(t,r))<-.0001f)continue;
                float q=a.q*r+b.q*s+c.q*t;
                int i=y*w+x;
                if(q<=zbuf[i]) continue;
                zbuf[i]=q;
                put(i,tex.at((a.u*r+b.u*s+c.u*t)/q,(a.v*r+b.v*s+c.v*t)/q));
            }
        }
    }
    void room(int stop,float angle,const Camera& cam,const Texture& tex) {
        // Projective coordinates use reciprocal depth to keep straight lines straight.
        const int n=240;
        Vertex rows[2][n+1];
        for(int j=-13;j<=148;j++){
            Vertex *row=rows[(j+14)%2],*prev=rows[(j+15)%2];
            for(int i=0;i<=n;i++){
                float u=i*4,v=j*4;
                float d=depth(stop,u,max(0.f,min(v,540.f)));
                Point p=rotate({(u-480)*d/F,(v-270)*d/F,R+d},angle);
                Vertex q=cam.project(p,u,min(abs(v),1080-v));
                q.x*=scale; q.y*=scale;
                row[i]=q;
                if(i==0||j==-13)continue;
                triangle(prev[i-1],prev[i],row[i],tex);
                triangle(prev[i-1],row[i],row[i-1],tex);
            }
        }
    }

    // Intersect view rays with the steel jamb, a sheet of glass and two rails.
    // Reflections sample the opposite side of the display at the mirrored ray.
    void divider(const Camera& cam,const Texture& a,const Texture& b,float amount,int from) {
        const float railDistance[]={0,4.44f,4.90f,4.15f,4.40f,4.28f,4.65f};
        const float widths[]={0,.041f,.085f,.039f,.135f,.059f,.072f};
        const float railZ=railDistance[from], width=widths[from];
        float s=sin(cam.yaw),c=cos(cam.yaw);
        for(int x=0;x<w;x++) {
            float nx=((x+.5f)/scale-480)/cam.f;
            float rx=nx*c+s, rz=c-nx*s;
            if(rz<=0)continue;
            auto atZ=[&](float z){return cam.x+rx*(z-cam.z)/rz;};
            float wallX=atZ(6.24f),nearX=atZ(railZ),railX=atZ(railZ+.36f);
            float zg=abs(rx)<1e-6f?-1:cam.z-rz*cam.x/rx;
            bool pane=zg>railZ&&zg<6.28f;
            float dist=abs(wallX);
            bool post=dist<.211f, bar=abs(nearX)<width,rail=abs(railX)<.017f;
            float shade=.24f*smooth(.48f,.19f,dist);
            float glow=amount*(.72f/(1+800*nearX*nearX)+.20f/(1+200*wallX*wallX));
            if(!post&&!bar&&!pane&&!rail&&shade==0&&glow<.003f)continue;
            float inv=(rx*c-rz*s);
            float gloss=pow(clamp01(1.f-abs(inv)*1.8f),5.f);
            for(int y=0;y<h;y++){
                int i=y*w+x;
                float v=(y+.5f)/scale;
                float ny=(v-270-cam.pitch)/cam.f;
                Color env=(cam.x<0 ? a:b).at(480-412*inv,12+.95f*v);
                Color col=get(i)*(1-shade);
                if(post) {
                    float groove=.5f+.5f*cos(360*wallX);
                    col=Color{10,16,22}+env*(.05f+.10f*gloss+.08f*groove);
                    if(dist<.128f) col=Color{26,19,15}+Color{47,29,14}*groove+env*.085f;
                    if(dist>.137f && dist<.151f) col=Color{92,60,29}+env*.78f;
                    if(dist>.18f) col=env*(.09f+.4f*smooth(.18f,.212f,dist));
                }
                if(pane) {
                    float view=abs(rx)/rz;
                    float reflection=.09f+.35f*pow(1-min(1.f,view),5.f);
                    float gy=cam.y+ny*(zg-cam.z)/rz;
                    Color reflected=(cam.x<0 ? a:b).at(480+445*rx/rz,270+ny*727);
                    col=mix(col,reflected,reflection)+Color{0,5,7};
                    if(abs(gy-.31f)<.008f||abs(gy-.344f)<.002f)
                        col=mix(col,{212,228,233},.46f);
                }
                if(rail) {
                    float t=railX/.017f;
                    col=env*(.35f+.5f*t*t)+Color{85,66,45}*(1+cos(8*t));
                }
                if(bar) {
                    float t=nearX/width;
                    col=Color{5,12,17}+env*(.08f+.24f*t*t);
                    if(abs(t)>.78f)col=env*(.25f+.64f*smooth(.78f,1,abs(t)))+Color{34,23,14};
                    if(from==4) {
                        float rib=.5f+.5f*cos(47*t);
                        if(abs(t)<.78f)col=Color{16,19,22}+env*(.10f+.28f*rib*rib);
                        if(abs(t)>.77f&&abs(t)<.82f)col=Color{246,154,54};
                    } else if(from==2) {
                        col=env*(.33f+.22f*t)+Color{137,110,78}*(.52f+.49f*sin(11*t));
                        if(abs(t)<.17f)col={255,218,159};
                    } else if(abs(t)<.095f)col={140,243,255};
                }
                col=col+((from==2||from==4)?Color{65,34,11}:Color{8,63,85})*glow;
                put(i,col);
            }
        }
    }
    void gallery(int from,const Texture& a,const Texture& b,float progress) {
        // Individual paths: the kitchen tour leans into the ranges, whereas
        // the path to the drafting table rounds the corner more tightly.
        const float sway[]={0,.05f,-.032f,.016f,.07f,-.027f,.018f};
        const float push[]={0,.71f,.34f,.53f,.42f,.82f,.33f};
        const float rise[]={0,.07f,-.035f,.046f,-.025f,.06f,-.02f};
        float t=smooth(0,1,progress);
        float arch=sin(PI*t);
        float bearing=TURN*(t-.5f);
        float radius=R+push[from]*arch*arch;
        float phase=progress*PI*6;
        Point eye=rotate({.012f*arch*sin(phase),arch*(.012f*sin(phase*2)-rise[from]),radius},bearing);
        Camera cam={eye.x,eye.y,eye.z,bearing+sway[from]*arch, F+52*arch,arch*(2.5f+.75f*sin(phase))};
        room(from,-TURN*.5f,cam,a);
        room((from+1)%7,TURN*.5f,cam,b);
        divider(cam,a,b,arch,from);
    }
    // A straight 5.6 m approach from the threshold to the counter.
    // The entry and reception cameras share the same desk surface. The close
    // survey supplies the higher frequency detail on it as the camera advances.
    void entrance(const Texture& a,const Texture& b,float progress) {
        float t=smooth(0,1,progress);
        float arch=sin(PI*t),phase=PI*progress*8;
        float z=5.60f*t, ex=.0482f*t+arch*(.015f*sin(phase)+.11f*cos(PI*t));
        float ey=-.128f*t+arch*(.012f*sin(phase*2)-.015f);
        float yaw=-.014f*arch*cos(PI*t);
        float pitch=.004f*arch*sin(phase);
        for(int y=0;y<h;y++){
            float v=(y+.5f)/scale;
            float ry=(v-270)/F+pitch;
            for(int x=0;x<w;x++){
                float u=(x+.5f)/scale;
                float rx=(u-480)/F+yaw;
                // Intersections with glass entrance, display aisles and polished slab.
                float d=10.f;
                if(ry>.0001f)d=min(d,z+(2.12f-ey)/ry);
                if(ry<-.0001f)d=min(d,z+(-2.06f-ey)/ry);
                if(abs(rx)>.0001f)d=min(d,z+(copysignf(2.68f,rx)-ex)/rx);
                float px=ex+rx*(d-z),py=ey+ry*(d-z);
                float au=480+F*px/d,av=270+F*py/d;
                float door=480+F*(ex+rx*(3.78f-z))/3.78f;
                if(z<3.78f && (door<202||door>769)){
                    au=door;
                    av=270+F*(ey+ry*(3.78f-z))/3.78f;
                }
                Color col=a.at(au,av);
                // The approach camera and the close-up have slightly different
                // vertical fields of view. Calibrate to the countertop and eye line.
                float reach=10-z;
                float deskX=ex-.0482f+rx*reach;
                float deskY=ey+.128f+ry*reach;
                float uDesk=480+F*deskX/4.40f;
                float vDesk=270+F*deskY/mix(4.03f,4.40f,t);
                // The pair of trees flank the desk on the next plane, and
                // the overhead track recedes above the heads of the hosts.
                float rear=smooth(287,524,abs(uDesk-480));
                float ceiling=smooth(51,-65,vDesk);
                float back=.68f*rear+.75f*ceiling;
                float backX=.68f*rear;
                float bu=480+F*(deskX+rx*backX)/(4.40f+backX);
                float bv=270+F*(deskY+ry*back)/(mix(4.03f,4.40f,t)+back);
                float side=min(bu,960-bu);
                float width=max(.01f,91.f*(1-smooth(.94f,1,t)));
                float top=smooth(0,width*.34f,bv);
                float detail=smooth(.025f,.115f,t)*top*smooth(0,width*.87f,side);
                if(detail>0 && bv<540) {
                    float front=smooth(388,398,vDesk);
                    float trim=smooth(285,295,au);
                    float boundary=mix(trim,1.f,smooth(.90f,1,t));
                    detail*=mix(1.f,boundary,front);
                    // Round the desk return into the veneer of the wide view.
                    detail*=mix(1.f,smooth(682,659,au),front*(1-smooth(.88f,1,t)));
                    detail*=smooth(540,540-width*.86f,bv);
                    col=mix(col,b.at(bu,bv),detail);
                }
                put(y*w+x,col);
            }
        }
    }
};
#include "reception-motion.h"
int main(int argc,char**argv){
    if(argc!=8 && argc!=9)return 1;
#ifdef _WIN32
    _setmode(1,_O_BINARY);
#endif
    Texture a(argv[1]),b(argv[2]);
    auto background=argc==9 ? make_unique<Texture>(argv[8]) : nullptr;
    int from=atoi(argv[3]),width=atoi(argv[4]),n=atoi(argv[5]),begin=atoi(argv[6]),last=atoi(argv[7]);
    for(int index=begin;index<=last;index++){
        Frame frame(width);
        float t=float(index)/(n-1);
        auto expose=[&](Frame& out,float time){
            if(from==0)out.entrance(a,b,time);
            else out.gallery(from,a,b,time);
        };
        if(from==0 && background && t>.15f && t<.88f) {
            Texture staged=b;
            reception::perform(staged,b,*background,t);
            frame.entrance(a,staged,t);
        } else expose(frame,t);
        // Sample the camera through a short shutter interval so thin
        // highlights don't strobe as the near rail crosses the frame.
        if(width>960 && index>0 && index<n-1 && from!=0) {
            Frame early(width),late(width);
            expose(early,t-.115f/(n-1));
            expose(late,t+.115f/(n-1));
            for(size_t p=0;p<frame.rgb.size();p++)
                frame.rgb[p]=(early.rgb[p]+2*frame.rgb[p]+late.rgb[p]+2)/4;
        }
        {
            if(fwrite(frame.rgb.data(),1,frame.rgb.size(),stdout)!=frame.rgb.size())exit(3);
        }
    }
    return 0;
}
