const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const groups = {
  solutions:['services', 'wpThemes', 'features'],
  'our-work':['gallery', 'apps'],
  'about-us':['team'],
  questions:['faq'],
  'get-in-touch':['contact', 'demoIntake', 'booking', 'cta']
};
const context = {window:{}, document:{documentElement:{dataset:{dpGroups:JSON.stringify(groups)}}}};
vm.runInNewContext(readFileSync('assets/js/dp-navigation.js', 'utf8'), context);
const nav = context.window.DigitalPulseNavigation;
assert.equal(nav.formatAppsLabel('DIGITALPULSE LIETOTNES', 'lv'), 'DigitalPulse lietotnes');
assert.equal(nav.formatAppsLabel('ПРИЛОЖЕНИЯ DIGITALPULSE', 'ru'), 'Приложения DigitalPulse');
const original = [
  {label:'Services', href:'#services', children:[{label:'Locations', href:'/locations/'}]},
  {label:'Portfolio', href:'#gallery'},
  {label:'How it works', href:'#process'},
  {label:'Contact', href:'#contact'},
  {label:'All sections', href:'/page/all-sections'}
];
const data = {header:{menu:original}};
for (const name of Object.values(groups).flat()) data[name] = {enabled:name !== 'booking'};
const api = {data, lang:'lv', localizedValue:path=>path.endsWith('.preheader') ? 'LV ' + path.split('.')[0] : '', t:value=>value, href:value=>'/lv' + value, serviceHref:slug=>(api.lang==='lv'?'/lv':'')+'/services/'+slug+'/'};
const menu = nav.build(api);
assert.equal(menu.length, 5);
assert.equal(menu[3].href, '/lv/services/agency-white-label-partnerships/');
assert.equal(menu[3].label, 'For agencies');
assert.equal(original[0].children.length, 1);
assert(menu[0].children.some(item=>item.href==='/locations/'));
assert(menu[0].children.some(item=>item.href==='/page/solutions#wp-themes' && item.label==='LV wpThemes'));
assert(menu[1].children.some(item=>item.href==='/page/our-work#apps'));
assert(menu[1].children.some(item=>item.href==='/page/about-us#team'));
assert(menu[0].children.some(item=>item.href==='/page/get-in-touch#demo-request' && item.label==='LPCMS · LV demoIntake'));
assert(menu[2].children.some(item=>item.href==='/page/questions#faq'));
assert(!menu[4].children.some(item=>item.href.endsWith('#faq') || item.href.endsWith('#demo-request') || item.href.endsWith('#cta')));
assert(!menu[4].children.some(item=>item.href.endsWith('#booking')));
assert(!menu[0].children.some(item=>item.href.endsWith('#services')));

const h = (type, props, ...children) => ({type, props:props || {}, children});
const translate = (api, item) => item.label;
let selected = null;
const render = expanded=>nav.render({h, api, items:menu, mobile:true, expanded, setExpanded:value=>{selected=value;}, setOpen:()=>{}, translate});
const closed = render(null).children[0][0];
const toggle = closed.children[0].children[1];
assert.equal(toggle.props['aria-expanded'], false);
assert.equal(closed.children[1], null);
toggle.props.onClick();
assert.equal(selected, 0);
const opened = render(selected).children[0][0];
assert.equal(opened.children[0].children[1].props['aria-expanded'], true);
assert.equal(opened.children[1].props.className, 'mobile-submenu');
assert.equal(opened.children[1].props.id, opened.children[0].children[1].props['aria-controls']);
const desktop = nav.render({h, api, items:menu, mobile:false, expanded:null, setExpanded:()=>{}, setOpen:()=>{}, translate}).children[0];
assert(desktop[0].props.className.includes('dp-mega-services'));
assert(desktop[1].props.className.includes('dp-mega-gallery'));
assert(!desktop[2].props.className.includes('dp-has-mega'));
const megaLink = desktop[0].children[1].children[0][0].children[0];
assert.equal(megaLink.children[0].props.className, 'dp-mega-icon');
assert.equal(megaLink.children[1].children[0], 'Locations');
assert.equal(desktop[3].children[0].props.href, '/lv/services/agency-white-label-partnerships/');
assert.equal(desktop[3].children[0].props.hrefLang, 'lv');
api.lang = 'ru';
const fallback = nav.build(api)[3];
assert.equal(fallback.href, '/services/agency-white-label-partnerships/');
assert.equal(fallback.language, 'en');
data.header.agencyLinkEnabled = false;
assert.equal(nav.build(api).length, 4);
data.header.agencyLinkEnabled = true;
data.services.enabled = false;
assert.equal(nav.build(api).length, 4);
data.services.enabled = true;
original[0].children.push({label:'Agency', href:'/services/agency-white-label-partnerships/'});
assert.equal(nav.build(api).length, 4);
console.log('Navigation grouping, localization, disabled sections, existing links and mobile controls passed.');
