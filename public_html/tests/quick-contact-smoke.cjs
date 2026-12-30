const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('assets/js/lpcms-public-seo-v72.js', 'utf8');
const start = source.indexOf('    function contactTargets(');
const end = source.indexOf('    function Contact(', start);
assert.ok(start >= 0 && end > start);

const state = [];
let stateIndex = 0;
let modal = null;
const events = [];
const context = {
  h: (type, props, ...children) => ({type, props: props || {}, children: children.flat().filter(Boolean)}),
  cls: (...parts) => parts.filter(Boolean).join(' '),
  icon: name => name,
  useState: initial => {
    const index = stateIndex++;
    if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
    return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
  },
  useRef: () => ({current: null}),
  useEffect: () => {},
  mediaUrl: value => value,
  location: {pathname: '/'},
  AGENCY_SERVICE: 'Agency & White-label Partnership',
  trackContact: (data, method) => events.push(method)
};
vm.runInNewContext(source.slice(start, end) + '\nthis.render = QuickContact; this.targets = contactTargets;', context);

const api = {
  data: {contact: {details: {phone: '+44 1234 567890', email: 'test@example.com'}}, chatbot: {enabled: false}},
  t: value => value,
  localizedValue: () => 'Hello from the visitor',
  setModal: value => { modal = value; }
};
const render = () => { stateIndex = 0; return context.render({api}); };
let tree = render();
assert.equal(tree.children.length, 1);
assert.equal(tree.children[0].props['aria-expanded'], false);
tree.children[0].props.onClick();
tree = render();
const actions = tree.children[0].children;
assert.equal(tree.children[1].props['aria-expanded'], true);
assert.equal(actions.length, 4);
assert.equal(actions[1].props.href, 'mailto:test@example.com');
assert.equal(actions[2].props.href, 'tel:+441234567890');
actions[3].props.onClick();
assert.equal(state[0], false);
assert.equal(state[1], true);
tree = render();
let body = tree.children[0].children[1];
let send = body.children[5];
assert.equal(send.props.href, 'https://wa.me/441234567890?text=Hello%20from%20the%20visitor');
assert.equal(send.props.rel, 'noopener noreferrer');
body.children[2].children[1].props.onClick();
body = render().children[0].children[1];
send = body.children[5];
assert.equal(send.props.href, 'https://wa.me/441234567890?text=Hi!%20I%20need%20help%20with%20an%20online%20store.');
body.children[4].props.onChange({target: {value: '   '}});
send = render().children[0].children[1].children[5];
assert.equal(send.props.href, undefined);
assert.equal(send.props['aria-disabled'], true);
body.children[4].props.onChange({target: {value: 'Can you help?'}});
send = render().children[0].children[1].children[5];
send.props.onClick({});
assert.deepEqual(events, ['whatsapp']);
assert.equal(state[1], true);
state[1] = false;
state[0] = true;
render().children[0].children[0].props.onClick();
assert.equal(modal.type, 'form');
assert.equal(state[0], false);
assert.equal(modal.service, undefined);
context.location.pathname = '/lv/services/agency-white-label-partnerships/';
state[0] = true;
render().children[0].children[0].props.onClick();
assert.equal(modal.service, 'Agency & White-label Partnership');

const window = {};
vm.runInNewContext(fs.readFileSync('assets/js/dp-home-components.js','utf8'), {window});
const {SocialLinks} = window.DigitalPulseHome({...context, translate: (api, item, key) => item[key]});
const socialApi = {
  t: api.t,
  data: {
    contact: {social: [{url: 'https://example.com/old'}]},
    footer: {social: [
      {url: 'https://x.com/'},
      {url: 'https://twitter.com?ref=site'},
      {url: 'https://x.com/company', label: 'X', icon: 'bi bi-twitter-x'},
      {url: 'https://example.com/', label: 'Clutch', iconImage: '/clutch.svg'}
    ]}
  }
};
for (const area of ['contact', 'footer']) {
  const row = SocialLinks({api: socialApi, area});
  assert.equal(row.props.className, area + '-socials');
  assert.deepEqual(row.children.map(link => link.props.href), ['https://x.com/company','https://example.com/']);
  assert.equal(row.children[0].children[0], 'bi bi-twitter-x');
  assert.equal(row.children[1].props['aria-label'], 'Clutch');
  assert.equal(row.children[1].children[0].props.src, '/clutch.svg');
}
socialApi.data.footer.social = [];
assert.equal(SocialLinks({api: socialApi, area: 'contact'}), null);

const formStart = source.indexOf('    function FormModal(');
const formEnd = source.indexOf('    function InstallModal(', formStart);
assert.ok(formStart >= 0 && formEnd > formStart);
const formContext = {
  h: context.h,
  icon: context.icon,
  useState: initial => [initial, () => {}],
  HCaptchaWidget: () => null,
  AGENCY_SERVICE: context.AGENCY_SERVICE
};
vm.runInNewContext(source.slice(formStart, formEnd) + '\nthis.render = FormModal;', formContext);
const formApi = {
  data: {settings: {hcaptcha: {}}, services: {items: [{title: 'WordPress'}]}},
  localizedValue: () => 'WordPress',
  t: value => value === context.AGENCY_SERVICE ? 'Translated agency' : value
};
const modalTree = formContext.render({api: formApi, modal: {service: context.AGENCY_SERVICE}, onClose: () => {}});
const find = (node, type) => node && typeof node === 'object'
  ? [...(node.type === type ? [node] : []), ...(node.children || []).flatMap(child => find(child, type))]
  : [];
const select = find(modalTree, 'select')[0];
assert.equal(select.props.value, context.AGENCY_SERVICE);
assert.equal(find(select, 'option').filter(option => option.props.value === context.AGENCY_SERVICE).length, 1);
assert.equal(find(select, 'option').find(option => option.props.value === context.AGENCY_SERVICE).children[0], 'Translated agency');

assert.equal(context.targets({details: {phone: '01234 567890'}}).whatsapp, '');
assert.equal(context.targets({details: {phone: 'bad+12345678', email: 'bad'}}).phone, '');
assert.equal(context.targets({details: {email: 'bad'}}).email, '');
api.data.chatbot = {enabled: true, position: 'left'};
assert.match(render().props.className, /with-chat/);
api.data.chatbot.position = 'right';
assert.doesNotMatch(render().props.className, /with-chat/);

const tracked = [];
let consent = 'no';
const analytics = {
  window: {__cmsGaLoaded: true, gtag: (...args) => tracked.push(args)},
  localStorage: {getItem: () => consent}
};
const trackingStart = source.indexOf('    function trackContact(');
const trackingEnd = source.indexOf('    function translate(', trackingStart);
assert.ok(trackingStart >= 0 && trackingEnd > trackingStart);
vm.runInNewContext(source.slice(trackingStart, trackingEnd) + '\nthis.track = trackContact;', analytics);
const trackingData = {settings: {analytics: {ga4Id:'G-TEST', loadAfterCookieConsent:true}, cookies: {enabled:true}}};
analytics.track(trackingData, 'whatsapp');
assert.equal(tracked.length, 0);
consent = 'yes';
analytics.track(trackingData, 'whatsapp');
analytics.track(trackingData, 'form');
assert.equal(tracked[0][0], 'event');
assert.equal(tracked[0][1], 'contact');
assert.deepEqual(Object.keys(tracked[0][2]), ['method']);
assert.equal(tracked[0][2].method, 'whatsapp');
assert.equal(tracked[1][1], 'generate_lead');
assert.deepEqual(Object.keys(tracked[1][2]), ['method']);
console.log('Quick contact actions, consent-aware analytics and chat positioning passed.');
