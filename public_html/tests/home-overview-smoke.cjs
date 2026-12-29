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
const api = {data, Editable, localizedValue, t: value => value, href: value => value, setModal: () => {}};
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
data.services.enabled = false;
assert.equal(byClass(HomeOverview({api}), 'dp-home-offer').length, 0);

state = 5;
api.lang = 'en';
tree = PreviewHero({api});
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
