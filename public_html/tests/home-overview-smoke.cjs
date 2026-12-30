const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));
const context = {window: {matchMedia: () => ({matches: false}), DigitalPulseNavigation: {formatAppsLabel: value => value}}, document: {hidden: false}, React: {Fragment: Symbol('Fragment'), useRef: value => ({current:value})}};
vm.runInNewContext(fs.readFileSync('assets/js/dp-home-components.js', 'utf8'), context);

let state = 0;
const h = (type, props, ...children) => {
  if (typeof type === 'function') return type({...props, children});
  return {type, props: props || {}, children: children.flat(Infinity).filter(Boolean)};
};
let hookIndex = 0;
const useState = initial => hookIndex++ === 0 ? [state, value => { state = typeof value === 'function' ? value(state) : value; }] : [typeof initial === 'function' ? initial() : initial, () => {}];
const Container = ({children}) => h('container', null, ...children);
const Editable = props => h('editable', props);
const {HomeOverview: Overview, PreviewHero: Hero} = context.window.DigitalPulseHome({
  h, useState, useEffect: () => {}, Container, mediaUrl: value => value,
  icon: value => h('icon', {value}), HeroParticles: () => null
});
const HomeOverview = props => { hookIndex=0; return Overview(props); };
const PreviewHero = props => { hookIndex=0; return Hero(props); };
const localizedValue = path => {
  const keys=path.split('.'), field=keys.pop(), owner=keys.reduce((value,key)=>value?.[key],data);
  return owner?.i18n?.[api.lang]?.[field] ?? owner?.[field];
};
let openedModal = null;
const api = {data, Editable, localizedValue, t: value => value, href: value => value, serviceHref: slug => (api.lang === 'lv' ? '/lv' : '') + '/services/' + slug + '/', setModal: value => { openedModal = value; }};
const find = (node, predicate) => {
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...(node.children || []).flatMap(child => find(child, predicate))];
};
const byClass = (tree, name) => find(tree, node => node.props?.className?.split(' ').includes(name));

let tree = HomeOverview({api});
assert.equal(byClass(tree, 'dp-home-offer').length, 1);
assert.equal(byClass(tree, 'dp-home-ai-card').length, 3);
assert.equal(byClass(tree, 'dp-home-support-card').length, 3);
const tabs = byClass(tree, 'dp-home-demo-tabs')[0].children;
assert.equal(tabs[0].props['aria-pressed'], true);
tabs[1].props.onClick();
tree = HomeOverview({api});
assert.equal(byClass(tree, 'dp-home-demo-tabs')[0].children[1].props['aria-pressed'], true);
assert.equal(find(byClass(tree, 'dp-home-demo')[0], node => node.type === 'img')[0].props.src, data.homeOverview.shop.demos[1].image);
assert.equal(find(tree, node => node.type === 'details').length, 10);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'homeOverview.ai.items.0.features.0.text').length);
const shopButton = find(byClass(tree, 'dp-home-offer')[0], node => node.type === 'button' && node.props.className === 'btn-cms')[0];
shopButton.props.onClick();
assert.equal(openedModal.service, data.services.items.find(item => /WooCommerce/i.test(item.title)).title);
const aiButton = find(byClass(tree, 'dp-home-ai-note')[0], node => node.type === 'button')[0];
aiButton.props.onClick();
assert.equal(openedModal.service, data.services.items.find(item => /\bAI\b/i.test(item.title)).title);
assert.ok(find(tree, node => node.type === 'a' && node.props.href === '/services/ai-integration-automation/').length);
assert.ok(find(tree, node => node.type === 'a' && node.props.href === '/services/agency-white-label-partnerships/').length);
api.lang = 'lv';
tree = HomeOverview({api});
assert.ok(find(tree, node => node.type === 'a' && node.props.href === '/lv/services/ai-integration-automation/' && node.props.lang === 'lv').length);
assert.ok(find(tree, node => node.type === 'a' && node.props.href === '/lv/services/agency-white-label-partnerships/' && node.props.lang === 'lv').length);
api.lang = 'ru';
assert.ok(find(HomeOverview({api}), node => node.type === 'a' && node.props.href === '/services/agency-white-label-partnerships/' && node.props.lang === 'en').length);
data.services.enabled = false;
assert.equal(byClass(HomeOverview({api}), 'dp-home-offer').length, 0);

data.services.enabled = true;
data.header.agencyLinkEnabled = true;
// The legacy stored data fixture intentionally has no new agencySlide. Production
// receives this field through cms_storage_merge_defaults(cms_default_data(), ...).
data.hero.agencySlide = {enabled:true, title:'B2B & white-label development partnerships',text:'Senior technical partnership.',label:'B2B partnerships',buttonText:'Explore agency partnerships',image:'/assets/img/preview-hero-agency.webp',i18n:{lv:{title:'B2B un white-label izstrādes sadarbība',text:'Pieredzējis tehniskais partneris.',label:'B2B sadarbība',buttonText:'Uzzināt par aģentūru sadarbību'}}};
state = 6;
api.lang = 'en';
data.hero.marketing = {enabled: true, text: 'Powered by experience. Enhanced by AI.'};
tree = PreviewHero({api});
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'stats.items.0.number').length);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'hero.marketing.text').length);
data.hero.marketing.enabled = false;
assert.equal(find(PreviewHero({api}), node => node.type === 'editable' && node.props.path === 'hero.marketing.text').length, 0);
const heroTabs = byClass(tree, 'dp-preview-tabs')[0].children;
assert.equal(heroTabs[6].props['aria-label'], data.hero.lpcmsSlide.title);
assert.equal(heroTabs[7].props['aria-label'], data.services.items[5].title);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'hero.lpcmsSlide.title').length);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'hero.lpcmsSlide.text').length);
assert.equal(find(byClass(tree, 'dp-preview-artwork')[0], node => node.type === 'img')[0].props.src, data.hero.lpcmsSlide.image);
assert.ok(find(tree, node => node.type === 'a' && node.props.href === data.hero.lpcmsSlide.href).length);
data.hero.lpcmsSlide.enabled = false;
tree = PreviewHero({api});
assert.equal(byClass(tree, 'dp-preview-tabs')[0].children.length, 8);
assert.equal(byClass(tree, 'dp-preview-tabs')[0].children[6].props['aria-label'], data.services.items[5].title);
// Agency slide is directly after commerce, with a localised service CTA.
data.hero.lpcmsSlide.enabled=true;
state=1;
tree=PreviewHero({api});
assert.equal(byClass(tree,'dp-preview-tabs')[0].children[1].props['aria-label'],data.hero.agencySlide.title);
assert.equal(find(byClass(tree,'dp-preview-artwork')[0],n=>n.type==='img')[0].props.src,data.hero.agencySlide.image);
assert.ok(find(tree,n=>n.type==='editable'&&n.props.path==='hero.agencySlide.title').length);
assert.ok(find(tree,n=>n.type==='editable'&&n.props.path==='hero.agencySlide.text').length);
assert.ok(find(tree,n=>n.type==='a'&&n.props.href==='/services/agency-white-label-partnerships/'&&n.props.hrefLang==='en').length);
api.lang='lv';
tree=PreviewHero({api});
assert.equal(byClass(tree,'dp-preview-tabs')[0].children[1].props['aria-label'],data.hero.agencySlide.i18n.lv.title);
assert.ok(find(tree,n=>n.type==='a'&&n.props.href==='/lv/services/agency-white-label-partnerships/'&&n.props.hrefLang==='lv').length);
api.lang='ru';
assert.ok(find(PreviewHero({api}),n=>n.type==='a'&&n.props.href==='/services/agency-white-label-partnerships/'&&n.props.hrefLang==='en').length);
api.lang='en';
const finger=(x,y,id=1)=>({identifier:id,clientX:x,clientY:y});
const target={closest:()=>null};
const stage=()=>byClass(PreviewHero({api}),'dp-preview-stage')[0].props;
const swipe=(from,to,opts={})=>{
  const handlers=stage();
  handlers.onTouchStart({touches:[from],target:opts.target||target});
  if(opts.cancel)handlers.onTouchCancel();
  if(opts.multi)handlers.onTouchMove({touches:[from,finger(25,25,2)]});
  handlers.onTouchEnd({changedTouches:[to],touches:[]});
};
state=1;
swipe(finger(200,100),finger(100,103));assert.equal(state,2,'left swipe advances');
swipe(finger(100,100),finger(204,104));assert.equal(state,1,'right swipe goes back');
swipe(finger(100,100),finger(25,230));assert.equal(state,1,'vertical swipe stays on same slide');
swipe(finger(100,100),finger(75,101));assert.equal(state,1,'short drag is not a swipe');
swipe(finger(100,100),finger(25,101),{cancel:true});assert.equal(state,1,'cancelled gesture is ignored');
swipe(finger(100,100),finger(25,101),{multi:true});assert.equal(state,1,'pinch/multitouch is ignored');
swipe(finger(100,100),finger(25,101),{target:{closest:()=>({})}});assert.equal(state,1,'starting on a link is ignored');
state=0;swipe(finger(100,100),finger(200,100));assert.equal(state,8,'right swipe wraps to last slide');
swipe(finger(200,100),finger(100,100));assert.equal(state,0,'left swipe wraps to first slide');
data.hero.agencySlide.enabled=false;
assert.equal(byClass(PreviewHero({api}),'dp-preview-tabs')[0].children.length,8);
data.hero.agencySlide.enabled=true;data.header.agencyLinkEnabled=false;
assert.equal(byClass(PreviewHero({api}),'dp-preview-tabs')[0].children.length,8);
console.log('Homepage CMS sections, agency slide, localisation, mobile swipe and disabled services passed.');
