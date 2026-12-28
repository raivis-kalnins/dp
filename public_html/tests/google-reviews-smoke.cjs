const {readFileSync}=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');
const source=readFileSync('assets/js/dp-google-reviews.js','utf8');const translations=JSON.parse(readFileSync('assets/google-reviews-i18n.json','utf8'));const fallback='https://maps.app.goo.gl/fRbd5BHsRhPb4Kq89?g_st=ac';
function mount(lang,enabled,place,rating=0,manual=[]){
  const React={createElement:(type,props,...children)=>({type,props:props||{},children}),Fragment:'fragment',useRef:()=>({current:null}),useEffect:()=>{},useState:initial=>[initial?.state==='idle'&&place?{state:'ready',place}:typeof initial==='number'?rating:initial,()=>{}]};
  const context={React,window:{React},document:{getElementById:()=>({textContent:JSON.stringify({copy:translations[lang],lang,enabled,reviewUrl:fallback})})},URL,Intl,console};vm.createContext(context);vm.runInContext(source,context);
  function flatten(node,out=[]){if(Array.isArray(node)){node.forEach(n=>flatten(n,out));return out}if(!node||typeof node!=='object')return out;if(typeof node.type==='function')return flatten(node.type(node.props),out);out.push(node);node.children.forEach(n=>flatten(n,out));return out}
  return flatten(context.window.DigitalPulseReviews({api:{lang,data:{settings:{theme:{grid:'container'},customerReviews:{items:manual}}}}}));
}
for(const lang of Object.keys(translations)){
  const nodes=mount(lang,false,null);assert(nodes.some(n=>n.props.id==='google-reviews'));assert(nodes.some(n=>n.type==='dialog'));assert.equal(nodes.filter(n=>n.type==='input'&&n.props.name==='dpr-rating').length,5);assert(nodes.some(n=>n.type==='a'&&n.props.href===fallback));assert(!nodes.some(n=>n.props.className==='dpr-card'));
}
const review=(n)=>({name:'test-'+n,rating:n,text:{text:'fixture '+n,languageCode:'en'},authorAttribution:{displayName:'Test Author',uri:'https://www.google.com/maps/contrib/test'},googleMapsUri:'https://www.google.com/maps/test'});
const place={rating:3,userRatingCount:2,reviews:[review(1),review(5)],googleMapsLinks:{writeAReviewUri:'https://www.google.com/maps/test-write'}};
const nodes=mount('en',true,place,1);assert.equal(nodes.filter(n=>n.props.className==='dpr-card').length,2);assert(nodes.some(n=>n.props.className==='swiper dpr-swiper'));assert(nodes.some(n=>n.props.href===place.googleMapsLinks.writeAReviewUri));assert(nodes.some(n=>n.props['aria-label']==='1 / 5'));assert(nodes.some(n=>n.props['aria-label']==='5 / 5'));
const manual=mount('lv',false,null,0,[{name:'Test customer',company:'Test company',text:'Approved fixture',language:'lv',rating:0}]);
assert(manual.some(n=>n.props.className==='dpr-manual'));assert(manual.some(n=>n.type==='p'&&n.children.includes('Approved fixture')&&n.props.lang==='lv'));assert(!manual.some(n=>n.props['aria-label']==='0 / 5'));
const avatar=manual.find(n=>n.props.className==='dpr-avatar dpr-avatar-default');assert(avatar&&avatar.props['aria-hidden']==='true');assert(avatar.children.some(n=>n.type==='svg'));assert(!avatar.children.some(n=>typeof n==='string'));
const translated=mount('en',false,null,0,[{name:'Test customer',company:'',text:'Oriģināls',language:'lv',rating:0,translations:{en:'Translated fixture'}}]);
assert(translated.some(n=>n.type==='p'&&n.children.includes('Translated fixture')&&n.props.lang==='en'));assert(translated.some(n=>n.type==='p'&&n.children.includes('Oriģināls')&&n.props.lang==='lv'));assert(translated.some(n=>n.type==='details'));
console.log('Render smoke checks: 14 languages, Google fallback and slider, review modal, and separately labelled manual feedback.');
