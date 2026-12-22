"""Prepare source JSON and rollback-by-default SQL; no network or database writes."""
import argparse,csv,json,re,unicodedata,decimal,hashlib,html
from pathlib import Path
from lxml import html as lh,etree
a=argparse.ArgumentParser();a.add_argument('--input',type=Path,required=True);a.add_argument('--out',type=Path,required=True);a.add_argument('--products',type=Path,help='Choose exact CSV when multiple export files exist');args=a.parse_args()
base=Path(__file__).resolve().parents[1]/'supabase/manual/woocommerce-align'
def rows(p):
 with p.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def one(pattern):
 f=list(args.input.glob(pattern))
 if len(f)!=1:raise ValueError(f'Expected one {pattern}; found {len(f)}')
 return f[0]
def v(r,k):return (r.get(k) or '').strip()
def split(s):return [x.strip().replace('\\,',',') for x in re.split(r'(?<!\\),',s) if x.strip()]
def slug(s):
 return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
def txt(s):return html.unescape(s).strip()
def desc(s):
 s=txt(s);return None if s in ('','—','–') else s
def money(s):
 if not s:return None
 d=decimal.Decimal(s);assert d.is_finite() and d>=0 and d*100==(d*100).to_integral_value()
 return int(d*100)
def qty(s):return int(s) if s.isdecimal() and int(s)<99999 else None
def seo(s,n):return txt(s) if s and len(txt(s))<=n and '%%' not in s else None
allowed={'p','br','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','s','ul','ol','li','blockquote','pre','code','table','tbody','thead','tfoot','tr','td','th','hr'}
blocked={'script','style','img','picture','svg','iframe','object','embed','video','audio','source','noscript','form','input','button','figure'}
def clean(s):
 if not s:return None,[]
 root=lh.fragment_fromstring(s.replace('\\n','\n').replace('\x00',''),create_parent='div')
 for e in list(root.iterdescendants()):
  if e.getparent() is None:continue
  if not isinstance(e.tag,str):e.getparent().remove(e);continue
  if e.tag in blocked:e.drop_tree();continue
  if e.tag not in allowed:e.drop_tag();continue
  e.attrib.clear()
 out=(('<p>'+html.escape(root.text.strip())+'</p>') if root.text and root.text.strip() else '')+''.join(etree.tostring(e,method='html',encoding='unicode') for e in root)
 ps=[' '.join(e.text_content().split()) for e in root.xpath('.//p|.//li|.//h1|.//h2|.//h3|.//h4') if e.text_content().strip()]
 if not ps and root.text_content().strip():ps=[' '.join(root.text_content().split())]
 return (out if ps else None),ps
cats={};names={};stack=[]
for r in rows(one('wp-product_cat-pages-*.csv')):
 raw=v(r,'Name');prefix=re.match(r'^(?:—\s*)*',raw).group();level=prefix.count('—');name=txt(raw[len(prefix):]);assert level<=len(stack)
 stack=stack[:level]+[(v(r,'Slug'),name)];key='/'.join(x[0] for x in stack);label=' > '.join(x[1] for x in stack)
 item={'key':key,'name':name,'parent':'/'.join(x[0] for x in stack[:-1]) or None,'description':desc(v(r,'Description'))}
 if key in cats:
  assert cats[key]['name']==name and cats[key]['parent']==item['parent']
  if item['description'] and cats[key]['description'] and cats[key]['description']!=item['description']:raise ValueError('Conflicting category descriptions: '+key)
  item['description']=item['description'] or cats[key]['description']
 cats[key]=item;names.setdefault(label,set()).add(key)
def taxonomy(pattern):
 return [{'key':v(r,'Slug'),'name':txt(v(r,'Name')),'description':desc(v(r,'Description'))} for r in rows(one(pattern))]
brands=taxonomy('wp-product_brand-pages-*.csv');tags=taxonomy('wp-product_tag-pages-*.csv')
def lookup(xs):return {x['name'].casefold():x['key'] for x in xs}
bm=lookup(brands);tm=lookup(tags)
data=rows(args.products or one('wc-product-export-*.csv'));p=[r for r in data if r['Type']!='variation' and r['Published']=='1'];drafts=[r for r in data if r['Type']!='variation' and r['Published']!='1']
maps=json.loads((base/'confirmed-product-keys.json').read_text(encoding='utf-8'))
keys={r['lookup_id']:r['key'] for r in maps}
assert len(keys)==len(maps)
source_map={r['lookup_id']:r for r in maps}
for r in p:
 m=source_map[r['ID']]
 if m['name']!=r['Name'] or m['sku']!=r['SKU']:raise ValueError('Product identity changed since confirmed slug map; review before proceeding')
ids={r['ID']:keys[r['ID']] for r in p};skus={r['SKU']:ids[r['ID']] for r in p if r['SKU']}
assert len(set(ids.values()))==len(p)
globals={'Type Color':('color',['Blue','Clear','Orange','Purple','Yellow']),'Color':('color-white-black',['Black','White']),'Condition':('condition',['New','Seller Refurbished','Used']),'Origin':('origin',['Chicken Guy','Moultrie Empty Warehouse','Panera','RG Corner Bakery','Ruby Tuesday Equipment','University Warehouse']),'Style':('style',['Glass Door','Solid Door'])}
attrs={};terms={};issues=[]
for order,(name,(ak,vals)) in enumerate(globals.items()):
 attrs[ak]={'key':ak,'name':name,'global':True,'order':order}
 for i,t in enumerate(vals):terms[(ak,slug(t))]={'attribute':ak,'key':slug(t),'name':t,'order':i,'description':{'Chicken Guy':'Chicken Guy Facility','University Warehouse':'University Warehouse Inventory','Seller Refurbished':None}.get(t,t)}
def av(r,pk,variant=False):
 out=[]
 for i in range(1,6):
  n=v(r,f'Attribute {i} name');vs=split(v(r,f'Attribute {i} value(s)'))
  if not n or not vs or n in {'sku','category_id','currency'}:continue
  isglobal=n in globals
  ak=globals[n][0] if isglobal else 'local:'+pk+':'+slug(n)
  attrs.setdefault(ak,{'key':ak,'name':n,'global':isglobal,'order':i-1})
  for j,t in enumerate(vs):
   t=txt(t);tk=slug(t) or hashlib.sha256(t.encode()).hexdigest()[:16]
   k=(ak,tk)
   if k in terms and terms[k]['name']!=t:
    if terms[k]['name'].casefold()==t.casefold(): t=terms[k]['name']
    else:tk+='-'+hashlib.sha256(t.encode()).hexdigest()[:8];k=(ak,tk)
   if isglobal and k not in terms:issues.append({'kind':'new-global-term','attribute':ak,'value':t})
   terms.setdefault(k,{'attribute':ak,'key':tk,'name':t,'order':j})
   out.append({'attribute':ak,'term':tk,'name':t,'visible':v(r,f'Attribute {i} visible')=='1','option':variant,'order':i*100+j})
 return out
def images(r):return list(dict.fromkeys(split(v(r,'Images'))))
products=[];variants=[];parent_by_key={}
for r in p:
 pk=ids[r['ID']];h,ps=clean(v(r,'Description'));short,sps=clean(v(r,'Short description'));h=h or short;ps=ps or sps
 cat=[]
 for name in split(v(r,'Categories')):
  choices=names.get(txt(name),set())
  if len(choices)!=1:raise ValueError('Ambiguous category '+name)
  cat.extend(choices)
 tag=[]
 for name in split(v(r,'Tags')):
  key=tm.get(txt(name).casefold())
  if key:tag.append(key)
  else:issues.append({'kind':'unmatched-tag','product':pk,'name':name})
 brand=bm.get(txt(v(r,'Brands')).casefold())
 if v(r,'Brands') and not brand:issues.append({'kind':'unmatched-brand','product':pk,'name':v(r,'Brands')})
 specs={k:v(r,k) for k in ['Weight (lbs)','Length (in)','Width (in)','Height (in)'] if v(r,k)}
 item={'key':pk,'name':r['Name'],'sku':v(r,'SKU') or None,'kind':r['Type'],'visibility':r['Visibility in catalog'],'featured':r['Is featured?']=='1','html':h,'paragraphs':ps,'short_html':short,'seo_title':seo(v(r,'Meta: _yoast_wpseo_title'),200),'seo_description':seo(v(r,'Meta: _yoast_wpseo_metadesc'),500),'regular':money(v(r,'Regular price')),'sale':money(v(r,'Sale price')),'brand':brand,'categories':list(dict.fromkeys(cat)),'tags':list(dict.fromkeys(tag)),'attributes':av(r,pk),'specs':specs,'images':images(r),'stock':qty(v(r,'Stock')),'stock_text':v(r,'Stock'),'in_stock':v(r,'In stock?')=='1','members':[]}
 for child in split(v(r,'Grouped products')):
  ck=ids.get(child[3:]) if child.startswith('id:') else skus.get(child)
  if not ck:issues.append({'kind':'unmatched-group-member','product':pk,'member_sku':child})
  else:item['members'].append(ck)
 products.append(item);parent_by_key[pk]=item
for r in data:
 if r['Type']!='variation' or r['Published']!='1':continue
 ref=v(r,'Parent');pk=ids.get(ref[3:]) if ref.startswith('id:') else skus.get(ref)
 if not pk:raise ValueError('Unresolved variation parent')
 vs=av(r,pk,True);assert vs and len({x['attribute'] for x in vs})==len(vs)
 signature='|'.join(sorted(x['attribute']+'='+x['term'] for x in vs))
 vk='option-'+hashlib.sha256(signature.encode()).hexdigest()[:24]
 for x in vs:
  match=next((y for y in parent_by_key[pk]['attributes'] if (y['attribute'],y['term'])==(x['attribute'],x['term'])),None)
  if match:match['option']=True
  else:parent_by_key[pk]['attributes'].append(dict(x))
 _,ps=clean(v(r,'Description') or v(r,'Short description'))
 variants.append({'parent':pk,'key':vk,'existing_key':'legacy-'+r['ID'],'name':' / '.join(x['name'] for x in vs),'sku':v(r,'SKU') or None,'attributes':vs,'description':'\n\n'.join(ps) or None,'regular':money(v(r,'Regular price')),'sale':money(v(r,'Sale price')),'images':images(r),'stock':qty(v(r,'Stock')),'stock_text':v(r,'Stock'),'in_stock':v(r,'In stock?')=='1'})
assert len({(v['parent'],v['key']) for v in variants})==len(variants)
for p in products:
 p['attributes']=list({(x['attribute'],x['term']):x for x in p['attributes']}.values())
 prices=[x['regular'] for x in variants if x['parent']==p['key']]
 p['min']=p['max']=p['regular']
 if p['kind']=='variable' and prices and all(q is not None for q in prices):p['min'],p['max']=min(prices),max(prices)
 # grouped products are linked, not priced by summing children
 if p['kind']=='grouped':p['min']=p['max']=None
bundle={'categories':sorted(cats.values(),key=lambda x:(x['key'].count('/'),x['key'])),'brands':brands,'tags':tags,'attributes':list(attrs.values()),'terms':list(terms.values()),'products':products,'variants':variants,'unpublished_review':[{'name':r['Name'],'sku':r['SKU']} for r in drafts],'issues':issues}
args.out.mkdir(parents=True,exist_ok=True)
(args.out/'catalog.json').write_text(json.dumps(bundle,ensure_ascii=False,indent=2),encoding='utf-8')
payload=json.dumps(bundle,ensure_ascii=False,separators=(',',':')).replace("'","''")
sql=(base/'align-template.sql').read_text(encoding='utf-8').replace('__CATALOG_JSON__',"'"+payload+"'")
(args.out/'01_align_catalog_preview.sql').write_text(sql,encoding='utf-8')
summary={k:len(v) for k,v in bundle.items()}
summary.update(product_gallery_links=sum(len(p['images']) for p in products),variant_gallery_links=sum(len(v['images']) for v in variants),unique_image_urls=len(set(u for p in products+variants for u in p['images'])))
(args.out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
print(json.dumps(summary,indent=2)); print('Issues:',issues[:10])
