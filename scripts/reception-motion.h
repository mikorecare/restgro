// Reception performance. All landmarks are in the 960 x 540 camera survey.
// The room is static. Only the exposed parts of the clean plate are sampled.
namespace reception {
float sq(float x){return x*x;}
float beat(float t,float center,float halfWidth) {
    return smooth(halfWidth,0,abs(t-center));
}
struct Section { float at,lo,hi; };

// Sweep the silhouette along its long axis. Render the articulated surface
// with perspective UVs and depth testing where the projected profile folds.
template<class Background,class Pose>
void skin(Frame& frame,const Texture& tex,bool horizontal,
          initializer_list<Section> outline,Background behind,Pose pose) {
    constexpr int N=128;
    Vertex rows[2][N+1];
    int n=0;
    auto prev=outline.begin();
    for(auto next=prev+1;next!=outline.end();prev=next++) {
        int steps=int(2*(next->at-prev->at));
        for(int j=n?1:0;j<=steps;j++,n++) {
            float f=float(j)/steps;
            float a=mix(prev->at,next->at,f);
            float lo=mix(prev->lo,next->lo,f),hi=mix(prev->hi,next->hi,f);
            int axis=int(2*a);
            for(int i=int(2*lo)-1;i<=int(2*hi)+1;i++){
                int x=horizontal?axis:i,y=horizontal?i:axis;
                if(!frame.zbuf[x+y*1920]) frame.put(x+y*1920,behind((x+.5f)/2,(y+.5f)/2));
            }
            auto line=rows[n%2],last=rows[1-n%2];
            for(int i=0;i<=N;i++){
                float b=mix(lo,hi,float(i)/N);
                float u=horizontal?a:b,v=horizontal?b:a;
                auto p=pose(u,v,2.f*i/N-1);
                float q=1/(F+p.z);
                line[i]={2*p.x,2*p.y,q,u*q,v*q};
                if(n&&i){
                    frame.triangle(last[i-1],line[i-1],line[i],tex);
                    frame.triangle(last[i-1],line[i],last[i],tex);
                }
            }
        }
    }
}

void coolio(Frame& scene,const Texture& b,const Texture& room,float t){
    float look=smooth(.15f,.23f,t)*smooth(.77f,.70f,t);
    float blink=beat(t,.29f,.023f)+beat(t,.567f,.022f)+beat(t,.733f,.022f);
    float speech=smooth(.18f,.23f,t)*smooth(.47f,.41f,t)
                +smooth(.65f,.69f,t)*smooth(.805f,.765f,t);
    float open=beat(t,.244f,.037f)+.65f*beat(t,.307f,.032f)
              +beat(t,.367f,.041f)+.45f*beat(t,.417f,.023f)
              +beat(t,.698f,.03f)+.84f*beat(t,.752f,.031f);
    float round=beat(t,.307f,.044f)+beat(t,.409f,.028f);
    float brow=5*open+3*look+6*beat(t,.79f,.049f);
    for(int j=270;j<626;j++) for(int i=1130;i<1380;i++){
        float x=(i+.5f)/2,y=(j+.5f)/2;
        Color c=b.at(x,y);
        bool left=x<629;
        if(y<231){
            float dx=x-(left?600:657),dy=y-205;
            float eye=sq(dx/(left?20:17.6f))+sq(dy/24);
            float cheek=(left?232:231)+(left?.33f:-.33f)*dx+.012f*sq(dx);
            float inside=smooth(1,.91f,eye)*smooth(cheek,cheek-1,y);
            if(inside>0){
                float pupil=x-(left?603.5f:654.5f)+7*look;
                float py=y-212+3*look;
                float d=sq(pupil/11.5f)+sq(py/15.6f);
                Color white=Color{249,248,248}*(1-.17f*eye);
                Color iris=b.at(x+7*look,y+3*look);
                Color gaze=mix(white,iris,smooth(1.08f,.89f,d));
                float lid=181+48*blink-.009f*sq(dx);
                gaze=mix(gaze,Color{17,72,94},smooth(lid+1,lid,y));
                gaze=mix(gaze,b.at(x,241),smooth(lid-1,lid-2,y));
                c=mix(c,gaze,inside*max(look,smooth(0,.14f,blink)));
            }
            float rise=brow*smooth(180,169,y)*smooth(135,145,y);
            if(y<180)c=b.at(x,y+rise);
        }
        if(speech>0 && y>238 && y<311){
            // Smile corners stay high. The jaw opens independently of
            // lip rounding. Teeth follow the upper lip, tongue the jaw.
            float dx=x-630,edge=abs(dx);
            float h=mix(38,4+35*open,speech);
            float r=dx/(36-15*round-4*speech*(1-open));
            float arch=1-sq(r);
            float top=250+8*arch+4*round;
            float bottom=top+h*pow(max(0.f,arch),.64f);
            Color paint=mix(b.at(x,241),b.at(x,313),smooth(240,306,y));
            float chin=y-(267+h-.024f*sq(dx));
            paint=mix(paint,Color{7,27,37},smooth(1.8f,.7f,abs(chin))*smooth(14,7,edge));
            float corner=sq((abs(r)-.96f)/.16f)+sq((y-252)/5);
            float crease=abs(corner-1);
            paint=mix(paint,Color{6,20,29},smooth(.62f,.08f,crease)*smooth(253,248,y));
            float rim=min(min(y-top,bottom-y),35*(1-abs(r)));
            Color mouth={3,6,10};
            float teeth=min(min(y-top-2,top+11-y),30*(.85f-abs(r)));
            mouth=mix(mouth,Color{248,247,245}*(1-.3f*sq(r)),smooth(0,1,teeth)*smooth(7,15,h));
            float tongue=sq((r+.12f)/.56f)+sq((y-top-h+2)/12);
            mouth=mix(mouth,Color{13,148,199},smooth(1,.8f,tongue)*smooth(23,30,h)*smooth(1,3,rim));
            paint=mix(paint,mouth,smooth(-1,.25f,rim));
            c=mix(c,paint,smooth(0,.21f,speech)*smooth(45,39,edge)*rect(y,245,305,6));
        }
        scene.put(j*1920+i,c);
    }

    // Shoulder, elbow and cuff. Roll the wrist separately from the elbow.
    float wave=beat(t,.256f,.078f)+.86f*beat(t,.38f,.07f)
              +.45f*beat(t,.584f,.08f)+beat(t,.716f,.065f)+.62f*beat(t,.796f,.058f);
    float angle=.38f*wave+.12f*look;
    auto behind=[&](float x,float y){return room.at(x,y);};
    auto arm=[&](float x,float y,float){
        float w=smooth(711,742,x);
        float a=w*angle;
        float dx=x-737,dy=y-311;
        float u=737+dx*cos(a)-dy*sin(a),v=311+dy*cos(a)+dx*sin(a)-7*wave*w;
        float z=-13*sqrt(clamp01(1-sq((y-310)/18))) - 5*wave*w;
        return Point{u,v,z};
    };
    skin(scene,b,false,{{271,711,712},{282,711,723},{293,711,733},{297,711,738},
        {307,711,740},{315,713,748},{322,719,752},{327,728,742},{328,733,740}},behind,arm);
    skin(scene,b,false,{{276,745,764},{290,739,765},{301,733,764},{312,727,759},
        {320,723,754},{326,730,745},{328,734,740}},behind,arm);
    Point cuff=arm(754,286,0);
    skin(scene,b,false,{{207,731,737},{210,726,741},{216,723,743},{223,723,744},
        {232,726,747},{234,727,761},{238,729,767},{244,724,771},{251,722,774},
        {258,724,778},{265,729,780},{276,730,780},{284,733,778},{292,740,772},
        {297,747,767},{299,751,761}},behind,[&](float x,float y,float){
        float flex=smooth(244,223,y)*smooth(754,744,x);
        float a=angle+.23f*wave-.16f*look;
        float dx=x-754+flex*wave*7,dy=y-286+flex*wave*3;
        float z=-29-20*sqrt(clamp01(1-sq(dx/33)-sq((dy+23)/37)));
        return Point{cuff.x+dx*cos(a)-dy*sin(a),cuff.y+dy*cos(a)+dx*sin(a),z};
    });
}

void matt(Frame& scene,const Texture& b,float t){
    float reply=smooth(.411f,.455f,t)*smooth(.707f,.66f,t);
    float jaw=beat(t,.471f,.032f)+.62f*beat(t,.523f,.028f)+.91f*beat(t,.58f,.036f)
             +.57f*beat(t,.623f,.021f)+.78f*beat(t,.665f,.037f);

    // Leave the portrait intact. Only articulate the lower lip beneath the
    // original smile, keeping the upper teeth and both corners anchored.
    if(reply>0) for(int j=360;j<412;j++) for(int i=608;i<688;i++){
        float x=(i+.5f)/2,y=(j+.5f)/2;
        float dx=x-324;
        float weight=smooth(19,9,abs(dx));
        float upper=187-.009f*sq(dx);
        float lower=upper+3.8f*clamp01(1-sq(dx/19));
        float travel=reply*weight*(7.8f*jaw-3.1f);
        float edge=lower+travel;
        if(y<min(edge,lower)-.5f || y>=205 || weight==0)continue;

        Color lip=b.at(x,y-travel*smooth(205,edge+2,y));
        Color inside=b.at(x,y);
        if(travel>0){
            Color shadow=mix(Color{45,15,10},Color{105,38,31},smooth(lower,edge,y));
            inside=mix(inside,shadow,smooth(lower-.4f,lower+.4f,y)*smooth(0,1,travel));
        }
        scene.put(j*1920+i,mix(inside,lip,smooth(edge-.5f,edge+.5f,y)));
    }

    // Joined hands lead both forearms. Weight falls to zero at the planted
    // elbows. Roll at the wrists and curl the fingers on stressed syllables.
    float lift=.37f*beat(t,.481f,.094f)
              +.26f*beat(t,.589f,.08f)+.14f*beat(t,.66f,.052f);
    if(lift<.005f)return;
    auto shirt=[&](float x,float y){
        Color cloth=b.at(max(254.f,min(x,394.f)),341+(y-372)*.26f);
        float shade=.48f+.25f*smooth(0,26,lift*30);
        Color counter=b.at(x,427+(y-407)*.67f);
        Color under=mix(cloth*shade,counter*.74f,smooth(402,405,y));
        float w=smooth(200,258,x)*smooth(452,394,x);
        return mix(b.at(x,y),under,w*smooth(0,.12f,lift)*smooth(424,415,y)*smooth(370,389,y));
    };
    skin(scene,b,true,{{198,357,411},{217,355,412},{235,357,413},{253,364,413},
        {270,370,414},{280,372,414},{283,362,415},{294,364,418},{307,362,417},
        {327,367,415},{346,372,415},{361,370,413},{380,370,410},{400,363,409},
        {422,356,406},{442,356,405},{454,358,404}},shirt,[&](float u,float v,float){
        float left=smooth(198,286,u),right=smooth(454,355,u);
        float w=left*right;
        float bend=lift*w;
        float roll=(u-322)*.085f*bend;
        float curl=.54f*jaw*rect(u,272,306,9)*smooth(392,413,v);
        float z=-30*sqrt(clamp01(1-sq((v-389)/32)))-bend*8;
        float dx=(u<322?1:-1)*6*lift*lift*sin(PI*w);
        return Point{u+dx+curl*2.3f+bend*4,v-bend*26+roll-curl*3.5f,z};
    });
}
void perform(Texture& result,const Texture& b,const Texture& room,float t){
    Frame scene(1920);
    scene.rgb=b.bytes;
    coolio(scene,b,room,t);
    matt(scene,b,t);
    float weight=smooth(.15f,.225f,t)*smooth(.88f,.81f,t);
    if(weight<1)for(size_t i=0;i<scene.rgb.size();i++)
        scene.rgb[i]=byte_t(mix(b.bytes[i],scene.rgb[i],weight)+.5f);
    result.bytes.swap(scene.rgb);
}
}
