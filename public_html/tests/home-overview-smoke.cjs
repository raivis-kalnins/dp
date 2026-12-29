const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));
const context = {window: {matchMedia: () => ({matches: false}), DigitalPulseNavigation: {formatAppsLabel: value => value}}, document: {hidden: false}, React: {Fragment: Symbol('Fragment')}};
vm.runInNewContext(fs.readFileSync('assets/js/dp-home-components.js', 'utf8'), context);

let state = 0;
const h = (type, props, ...children) => {
  if (typeof type === 'function') return type({...props, children});
  return {type, props: props || {}, children: children.flat(Infinity).filter(Boolean)};
};
const useState = () => [state, value => { state = value; }];
const Container = ({children}) => h('container', null, ...children);
const Editable = props => h('editable', props);
const {HomeOverview, PreviewHero} = context.window.DigitalPulseHome({
  h, useState, useEffect: () => {}, Container, mediaUrl: value => value,
  icon: value => h('icon', {value}), HeroParticles: () => null
});
const localizedValue = path => path.split('.').reduce((value, key) => value?.[key], data);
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

state = 5;
api.lang = 'en';
data.hero.marketing = {enabled: true, text: 'Powered by experience. Enhanced by AI.'};
tree = PreviewHero({api});
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'stats.items.0.number').length);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'hero.marketing.text').length);
data.hero.marketing.enabled = false;
assert.equal(find(PreviewHero({api}), node => node.type === 'editable' && node.props.path === 'hero.marketing.text').length, 0);
const heroTabs = byClass(tree, 'dp-preview-tabs')[0].children;
assert.equal(heroTabs[5].props['aria-label'], data.hero.lpcmsSlide.title);
assert.equal(heroTabs[6].props['aria-label'], data.services.items[5].title);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'hero.lpcmsSlide.title').length);
assert.ok(find(tree, node => node.type === 'editable' && node.props.path === 'hero.lpcmsSlide.text').length);
assert.equal(find(byClass(tree, 'dp-preview-artwork')[0], node => node.type === 'img')[0].props.src, data.hero.lpcmsSlide.image);
assert.ok(find(tree, node => node.type === 'a' && node.props.href === data.hero.lpcmsSlide.href).length);
data.hero.lpcmsSlide.enabled = false;
tree = PreviewHero({api});
assert.equal(byClass(tree, 'dp-preview-tabs')[0].children.length, 7);
assert.equal(byClass(tree, 'dp-preview-tabs')[0].children[5].props['aria-label'], data.services.items[5].title);
console.log('Homepage CMS sections, demo tabs and disabled services passed.');
