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

assert.equal(context.targets({details: {phone: '01234 567890'}}).whatsapp, '');
assert.equal(context.targets({details: {phone: 'bad+12345678', email: 'bad'}}).phone, '');
assert.equal(context.targets({details: {email: 'bad'}}).email, '');
api.data.chatbot = {enabled: true, position: 'left'};
assert.match(render().props.className, /with-chat/);
api.data.chatbot.position = 'right';
assert.doesNotMatch(render().props.className, /with-chat/);
console.log('Quick contact actions, validation and chat positioning passed.');
