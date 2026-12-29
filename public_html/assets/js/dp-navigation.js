(() => {
  const groups = JSON.parse(document.documentElement.dataset.dpGroups || '{}');
  const aliases = {wpThemes:'wp-themes', contentList:'content-list', adminShowcase:'admin-tools', demoIntake:'demo-request'};
  const sectionIcons = {
    'wp-themes':'bi-window', features:'bi-code-slash', growth:'bi-graph-up-arrow',
    industries:'bi-buildings', cards:'bi-grid-3x3-gap', 'demo-request':'bi-lightning-charge',
    apps:'bi-phone', products:'bi-box-seam', about:'bi-people', stats:'bi-bar-chart',
    process:'bi-diagram-3', team:'bi-person-workspace', logos:'bi-patch-check',
    testimonials:'bi-chat-quote', 'admin-tools':'bi-sliders', 'content-list':'bi-card-list'
  };
  const sectionsByParent = {
    services: [{group:'solutions'}, {group:'get-in-touch', include:['demoIntake']}],
    gallery: [{group:'our-work'}, {group:'about-us'}],
    process: [{group:'questions'}],
    contact: [{group:'get-in-touch', exclude:['demoIntake', 'cta']}]
  };

  function formatAppsLabel(label, lang) {
    if (!label) return label;
    const formatted = label.toLocaleLowerCase(lang).replace(/digitalpulse/g, 'DigitalPulse');
    return formatted.charAt(0).toLocaleUpperCase(lang) + formatted.slice(1);
  }

  function build(api) {
    const items = (api.data.header.menu || [])
      .filter(item => !/\/page\/all-sections(?:[/?#]|$)/.test(item.href || ''))
      .map(item => {
        const anchor = String(item.href || '').split('#')[1];
        const groupNames = sectionsByParent[anchor];
        if (!groupNames) return item;
        const children = [...(item.children || [])];
        const anchors = new Set(children.map(child => String(child.href || '').split('#')[1]).filter(Boolean));
        anchors.add(anchor);
        groupNames.forEach(({group, include, exclude}) => (groups[group] || []).forEach(section => {
          if ((include && !include.includes(section)) || (exclude && exclude.includes(section))) return;
          if (!api.data[section]?.enabled) return;
          const id = aliases[section] || section;
          if (anchors.has(id)) return;
          let label = api.localizedValue(section + '.preheader') || api.localizedValue(section + '.title') || api.t(section);
          if (section === 'apps') label = formatAppsLabel(label, api.lang);
          if (section === 'demoIntake' && !/lpcms/i.test(label)) label = 'LPCMS · ' + label;
          children.push({label, href:'/page/' + group + '#' + id});
          anchors.add(id);
        }));
        return {...item, children};
      });
    const agencySlug='agency-white-label-partnerships';
    const hasAgency=item=>String(item.href||'').includes('/services/'+agencySlug) || (item.children||[]).some(hasAgency);
    if(api.data.header.agencyLinkEnabled!==false && api.data.services?.enabled && items.some(item=>String(item.href||'').split('#')[1]==='services') && !items.some(hasAgency)){
      const contactIndex=items.findIndex(item=>String(item.href||'').split('#')[1]==='contact');
      items.splice(contactIndex<0?items.length:contactIndex,0,{label:api.t('For agencies'),href:api.serviceHref(agencySlug),resolvedHref:true,language:api.lang==='lv'?'lv':'en'});
    }
    return items;
  }

  function render({h, api, items, mobile, expanded, setExpanded, setOpen, translate}) {
    const linkProps = item => ({
      className:mobile ? '' : 'nav-linkx',
      href:item?.resolvedHref ? item.href : api.href(item?.href || '#'),
      lang:item?.language,
      hrefLang:item?.language,
      target:item?.target === '_blank' ? '_blank' : undefined,
      rel:item?.target === '_blank' ? 'noopener noreferrer' : undefined,
      onClick:() => setOpen(false)
    });
    return h('ul', null, items.map((item, index) => {
      const children = item.children || [];
      const isExpanded = expanded === index;
      const label = translate(api, item, 'label');
      const subId = 'dp-mobile-submenu-' + index;
      const anchor = String(item.href || '').split('#')[1];
      const isContact = anchor === 'contact';
      const isMega = !mobile && children.length && (anchor === 'services' || anchor === 'gallery');
      const link = h('a', linkProps(item), label,
        !mobile && children.length ? h('span', {className:'nav-chevron', 'aria-hidden':'true'}) : null);
      return h('li', {
        key:index,
        className:(!mobile && children.length ? 'has-sub' : '') + (isContact ? ' dp-nav-contact' : '') + (isMega ? ' dp-has-mega dp-mega-' + anchor : '')
      },
        mobile && children.length
          ? h('div', {className:'dp-mobile-menu-row'}, link,
              h('button', {type:'button', className:'dp-mobile-submenu-toggle', 'aria-label':label,
                'aria-expanded':isExpanded, 'aria-controls':isExpanded ? subId : undefined,
                onClick:() => setExpanded(isExpanded ? null : index)},
                h('span', {className:'nav-chevron', 'aria-hidden':'true'})))
          : link,
        children.length && (!mobile || isExpanded)
          ? h('ul', {id:mobile ? subId : undefined, className:mobile ? 'mobile-submenu' : 'submenu'},
              children.map((child, childIndex) => {
                const childAnchor = String(child.href || '').split('#')[1];
                const icon = sectionIcons[childAnchor] || (String(child.href || '').includes('/locations') ? 'bi-geo-alt' : 'bi-arrow-up-right');
                return h('li', {key:childIndex},
                  h('a', linkProps(child),
                    isMega && h('span',{className:'dp-mega-icon','aria-hidden':'true'},h('i',{className:'bi ' + icon})),
                    h('span',{className:isMega?'dp-mega-label':undefined},translate(api, child, 'label'))));
              }))
          : null);
    }));
  }

  window.DigitalPulseNavigation = {build, render, formatAppsLabel};
})();
