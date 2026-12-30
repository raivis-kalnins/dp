window.DigitalPulseHome = ({h,useState,useEffect,Container,mediaUrl,icon,HeroParticles,translate}) => {
    function SocialLinks({api,area}){
      const profiles=api.data.footer?.social??api.data.contact?.social??[];
      const links=profiles.filter(profile=>{
        const url=profile?.url;
        return /^https:\/\/[^\s]+$/i.test(url)&&!/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/?(?:[?#].*)?$/i.test(url);
      });
      if(!links.length)return null;
      return h('div',{className:area+'-socials',role:'group','aria-label':api.t('Social media')},
        links.map(profile=>{
          const label=translate(api,profile,'label')||api.t('Social media');
          const className=area+'-social-link'+(profile.iconImage?' '+area+'-social-image-link':'');
          return h('a',{key:profile.url,href:profile.url,className,target:'_blank',rel:'noopener noreferrer','aria-label':label,title:label},
            profile.iconImage
              ?h('img',{src:mediaUrl(profile.iconImage),alt:'',loading:'lazy',decoding:'async',fetchPriority:'low',width:25,height:25})
              :icon(profile.icon||'bi bi-link-45deg')
          );
        })
      );
    }

    function PreviewHero({api}){
      const [active,setActive]=useState(0);
      const [progressCycle,setProgressCycle]=useState(0);
      const [paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const [hovered,setHovered]=useState(false);
      const [focused,setFocused]=useState(false);
      const [visible,setVisible]=useState(!document.hidden);
      const [touching,setTouching]=useState(false);
      const touchStart=React.useRef(null);
      const tabsRef=React.useRef(null);
      const pauseLabels={
        en:['Pause','Play'],lv:['Pauzēt','Atsākt'],ru:['Пауза','Продолжить'],fr:['Pause','Reprendre'],es:['Pausar','Reanudar'],
        de:['Pause','Fortsetzen'],pl:['Wstrzymaj','Wznów'],lt:['Pristabdyti','Tęsti'],et:['Paus','Jätka'],
        da:['Pause','Fortsæt'],no:['Pause','Fortsett'],sv:['Pausa','Fortsätt'],fi:['Pysäytä','Jatka'],is:['Gera hlé','Halda áfram']
      };
      const slides=[
        {path:'services.items.1',image:'preview-hero-commerce.webp',anchor:'#services',label:'E-commerce'},
        ...(api.data.services?.enabled!==false&&api.data.header?.agencyLinkEnabled!==false&&api.data.hero?.agencySlide?.enabled!==false&&api.data.hero?.agencySlide?.title?[{path:'hero.agencySlide',image:api.data.hero.agencySlide.image,serviceSlug:'agency-white-label-partnerships',labelPath:'hero.agencySlide.label'}]:[]),
        {path:'services.items.0',image:'preview-hero-websites.webp',anchor:'#services',label:'WordPress'},
        {path:'services.items.2',image:'preview-hero-systems.webp',anchor:'#services',label:'Web applications'},
        {path:'industries',image:'preview-hero-industries.webp',anchor:'#industries',labelPath:'industries.preheader'},
        {path:'apps',image:'preview-hero-applications.webp',anchor:'#apps',labelPath:'apps.preheader'},
        ...(api.data.hero?.lpcmsSlide?.enabled!==false&&api.data.hero?.lpcmsSlide?.title?[{path:'hero.lpcmsSlide',image:api.data.hero.lpcmsSlide.image,anchor:api.data.hero.lpcmsSlide.href,label:'LPCMS'}]:[]),
        {path:'services.items.5',image:'preview-hero-ai.webp',anchor:'#services',label:'AI'},
        {path:'services.items.4',image:'preview-hero-hosting-v93.svg',anchor:'#services',label:'Hosting + maintenance'}
      ];
      useEffect(()=>{
        const update=()=>setVisible(!document.hidden);
        document.addEventListener('visibilitychange',update);
        return()=>document.removeEventListener('visibilitychange',update);
      },[]);
      useEffect(()=>{
        const media=window.matchMedia('(prefers-reduced-motion: reduce)');
        const change=e=>{if(e.matches)setPaused(true);};
        media.addEventListener('change',change);
        return()=>media.removeEventListener('change',change);
      },[]);
      useEffect(()=>{
        if(paused||hovered||focused||touching||!visible)return;
        setProgressCycle(cycle=>cycle+1);
        const timer=window.setTimeout(()=>setActive(i=>(i+1)%slides.length),9000);
        return()=>window.clearTimeout(timer);
      },[active,paused,hovered,focused,touching,visible,slides.length]);
      useEffect(()=>{if(active>=slides.length)setActive(0);},[active,slides.length]);
      useEffect(()=>{
        const tabs=tabsRef.current;
        const tab=tabs?.querySelector('[aria-pressed="true"]');
        if(!tabs||!tab||tabs.scrollWidth<=tabs.clientWidth)return;
        const frame=tabs.getBoundingClientRect(), item=tab.getBoundingClientRect();
        const delta=item.left<frame.left?item.left-frame.left:item.right>frame.right?item.right-frame.right:0;
        if(delta)tabs.scrollLeft+=delta;
      },[active,slides.length]);
      const resetTouch=()=>{touchStart.current=null;setTouching(false);};
      const beginTouch=e=>{
        if(e.touches.length!==1||e.target?.closest?.('a,button,input,textarea,select,[contenteditable="true"]')){resetTouch();return;}
        const t=e.touches[0];touchStart.current={id:t.identifier,x:t.clientX,y:t.clientY};setTouching(true);
      };
      const moveTouch=e=>{if(e.touches.length!==1)resetTouch();};
      const endTouch=e=>{
        const start=touchStart.current, end=start&&Array.from(e.changedTouches||[]).find(t=>t.identifier===start.id);
        resetTouch();
        if(!start||!end||e.touches?.length)return;
        const dx=end.clientX-start.x,dy=end.clientY-start.y;
        if(Math.abs(dx)<45||Math.abs(dx)<=Math.abs(dy)*1.3)return;
        setActive(i=>(i+(dx<0?1:-1)+slides.length)%slides.length);
      };
      const slide=slides[active]||slides[0], controls=pauseLabels[api.lang]||pauseLabels.en;
      const progressPaused=paused||hovered||focused||touching||!visible;
      const title=api.localizedValue(slide.path+'.title')||'';
      const editableSlide=slide.path==='hero.lpcmsSlide'||slide.path==='hero.agencySlide';
      const text=api.localizedValue(slide.path+(slide.path.startsWith('services.')||editableSlide?'.text':'.subtitle'))||'';
      const experienceIndex=(api.data.stats?.items||[]).findIndex(item=>/web experience/i.test(item.label||''));
      const tabLabel=item=>{
        const label=item.labelPath?api.localizedValue(item.labelPath):api.t(item.label);
        return item.path==='apps'?window.DigitalPulseNavigation.formatAppsLabel(label,api.lang):label;
      };
      return h('section',{id:'home',className:'hero dp-preview-hero',
        onMouseEnter:()=>setHovered(true),onMouseLeave:()=>setHovered(false),
        onFocus:()=>setFocused(true),onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}},
        h(HeroParticles),
        h(Container,{api},
          h('div',{className:'dp-preview-stage',onTouchStart:beginTouch,onTouchMove:moveTouch,onTouchEnd:endTouch,onTouchCancel:resetTouch},
            h('div',{className:'dp-preview-copy'},
              h('div',{className:'dp-preview-market'},'UK & EU'),
              h(api.Editable,{path:'hero.slides.0.title',tag:'h1'}),
              api.data.hero?.marketing?.enabled!==false&&api.localizedValue('hero.marketing.text')&&h(api.Editable,{path:'hero.marketing.text',tag:'p',className:'dp-preview-marketing'}),
              api.data.stats?.enabled!==false&&experienceIndex>=0&&h('p',{className:'dp-preview-experience'},h(api.Editable,{path:`stats.items.${experienceIndex}.number`,tag:'strong'}),' ',h(api.Editable,{path:`stats.items.${experienceIndex}.label`,tag:'span'})),
              h('div',{key:slide.path,className:'dp-preview-slide-copy'},
                editableSlide?h(api.Editable,{path:slide.path+'.title',tag:'h2'}):h('h2',null,title),
                editableSlide?h(api.Editable,{path:slide.path+'.text',tag:'p'}):h('p',null,text)
              ),
              h('div',{className:'dp-preview-actions'},
                slide.serviceSlug?h('a',{className:'btn-cms',href:api.serviceHref(slide.serviceSlug),hrefLang:api.lang==='lv'?'lv':'en'},api.localizedValue(slide.path+'.buttonText'),' ↗'):h('a',{className:'btn-cms',href:api.href('#contact')},api.localizedValue('hero.slides.0.buttonText'),' ↗'),
                slide.serviceSlug?h('a',{className:'dp-home-more',href:api.href('#contact')},api.localizedValue('hero.slides.0.buttonText'),' →'):slide.anchor&&h('a',{className:'dp-home-more',href:api.href(slide.anchor)},title,' →')
              )
            ),
            h('div',{className:'dp-preview-artwork'},slide.image&&h('img',{key:slide.path,className:'dp-preview-art',draggable:false,src:mediaUrl(slide.image.startsWith('/')||slide.image.startsWith('http')?slide.image:'/assets/img/'+slide.image),alt:'',fetchPriority:active===0?'high':'auto',decoding:'async'}))
          ),
          h('div',{className:'dp-preview-controls'},
            h('div',{className:'dp-preview-tabs',ref:tabsRef},slides.map((item,i)=>h('button',{key:item.path,type:'button','aria-label':api.localizedValue(item.path+'.title'),'aria-pressed':active===i,onClick:()=>setActive(i)},h('span',{className:'dp-preview-number'},String(i+1).padStart(2,'0')),h('span',{className:'dp-preview-tab-label'},tabLabel(item))))),
            h('button',{type:'button',className:'dp-preview-pause','aria-label':paused?controls[1]:controls[0],title:paused?controls[1]:controls[0],onClick:()=>setPaused(v=>!v)},
              h('svg',{viewBox:'0 0 24 24',width:18,height:18,fill:'currentColor','aria-hidden':'true'},paused?h('path',{d:'M8 5v14l11-7z'}):h('path',{d:'M6 5h4v14H6zm8 0h4v14h-4z'})))
          ),
          h('div',{className:'dp-preview-progress','aria-hidden':'true'},
            h('span',{key:progressCycle,className:'dp-preview-progress-fill',style:{animationPlayState:progressPaused?'paused':'running'}})
          )
        )
      );
    }

    function HomeOverview({api}){
      const data=api.data, projects=data.gallery?.items||[], services=data.services?.items||[];
      const chosen=[projects.findIndex(p=>p.title==='Warehouse Central'),projects.findIndex(p=>String(p.title||'').includes('Jonis'))].filter(i=>i>=0);
      const shopIndex=services.findIndex(s=>/WooCommerce/i.test(s.title||''));
      const serviceIndexes=services.map((_,i)=>i).filter(i=>i!==shopIndex).slice(0,3);
      const aiIndex=services.findIndex(s=>/\bAI\b/i.test(s.title||''));
      return h(React.Fragment,null,
        h('section',{className:'dp-home-section dp-home-work'},h(Container,{api},
          h('div',{className:'dp-home-heading'},h('h2',null,api.localizedValue('gallery.title')),h('a',{href:api.href('#gallery')},api.t('Portfolio'),' ↗')),
          h('div',{className:'dp-home-grid'},
            h('a',{className:'dp-home-project',href:'https://garsubukete.lv/',target:'_blank',rel:'noopener noreferrer'},h('span',{className:'dp-home-project-media'},h('img',{src:mediaUrl('/assets/img/portfolio/preview-garsu-bukete.webp'),alt:'Garšu buķete',loading:'lazy',decoding:'async',width:896,height:2048})),h('strong',null,'Garšu buķete',h('span',{className:'dp-home-project-arrow','aria-hidden':'true'},'↗')),h('span',{className:'dp-home-project-category'},'WooCommerce')),
            ...chosen.map(i=>{const p=projects[i],isJonis=String(p.title||'').includes('Jonis');return h('button',{type:'button',key:i,className:'dp-home-project'+(isJonis?' dp-home-project-am-jonis':''),onClick:()=>api.setModal({type:'item',group:'gallery',index:i})},h('span',{className:'dp-home-project-media'},h('img',{src:mediaUrl(isJonis?'/assets/img/portfolio/preview-am-jonis.webp':p.image),alt:api.localizedValue(`gallery.items.${i}.alt`)||p.title||'',loading:'lazy',decoding:'async',width:isJonis?1024:614,height:isJonis?512:429})),h('strong',null,api.localizedValue(`gallery.items.${i}.title`),h('span',{className:'dp-home-project-arrow','aria-hidden':'true'},'↗')),h('span',{className:'dp-home-project-category'},api.localizedValue(`gallery.items.${i}.kind`)||api.t(p.category||'')));})
          )
        )),
        data.homeOverview ? h(HomeDetails,{api}) : h(React.Fragment,null,
        shopIndex>=0&&h('section',{className:'dp-home-section dp-home-shop'},h(Container,{api},h('div',{className:'dp-home-shop-grid'},
          h('div',null,h('span',{className:'dp-home-eyebrow'},'WooCommerce'),h('h2',null,api.localizedValue(`services.items.${shopIndex}.title`)),h('p',null,api.localizedValue(`services.items.${shopIndex}.text`)),h('a',{className:'btn-cms',href:api.href('#services')},api.t('Services'),' ↗'),' ',h('a',{className:'dp-home-more',href:api.href('#pricing')},api.t('Pricing'),' →')),
          h('a',{className:'dp-home-shop-image',href:'https://garsubukete.lv/',target:'_blank',rel:'noopener noreferrer'},h('img',{src:mediaUrl('/assets/img/portfolio/preview-shop.webp'),alt:'Garšu buķete',loading:'lazy',decoding:'async',width:1200,height:900}),h('strong',null,'Garšu buķete ↗'))
        ))),
        aiIndex>=0&&h('section',{className:'dp-home-section dp-home-ai'},h(Container,{api},
          h('div',{className:'dp-home-heading'},h('h2',null,api.localizedValue(`services.items.${aiIndex}.title`)),h('a',{href:api.href('#services')},api.t('Services'),' ↗')),
          h('div',{className:'dp-home-grid'},[`services.items.${aiIndex}`,'features.items.6','growth.items.4'].map(path=>h('article',{className:'dp-home-service',key:path},icon('bi bi-stars'),h('h3',null,api.localizedValue(path+'.title')),h('p',null,api.localizedValue(path+'.text')))))
        )),
        h('section',{className:'dp-home-section dp-home-services'},h(Container,{api},
          h('div',{className:'dp-home-heading'},h('h2',null,api.localizedValue('services.title')),h('a',{href:api.href('#services')},api.t('Services'),' ↗')),
          h('div',{className:'dp-home-grid'},serviceIndexes.map(i=>h('article',{className:'dp-home-service',key:i},icon(services[i].icon||'bi bi-stars'),h('h3',null,api.localizedValue(`services.items.${i}.title`)),h('p',null,api.localizedValue(`services.items.${i}.text`)),h('a',{href:api.href('#services')},api.t('Services'),' ↗'))))
        )))
      );
    }

    function HomeDetails({api}){
      const {shop={},ai={},support={}}=api.data.homeOverview;
      const serviceItems=api.data.services?.items||[];
      const shopIndex=serviceItems.findIndex(item=>/WooCommerce/i.test(item.title||''));
      const aiIndex=serviceItems.findIndex(item=>/\bAI\b/i.test(item.title||''));
      const [activeDemo,setActiveDemo]=useState(0);
      const demos=shop.demos||[];
      const selectedDemo=demos[activeDemo]||demos[0];
      const demoIndex=demos.indexOf(selectedDemo);
      const E=api.Editable;
      const field=(path,tag,className)=>h(E,{path:'homeOverview.'+path,tag,className});
      const checkList=(items,base)=>h('ul',{className:'dp-home-checks'},(items||[]).map((item,i)=>h('li',{key:i},field(`${base}.${i}.text`,'span'))));
      if(api.data.services?.enabled===false)return null;
      return h(React.Fragment,null,
        h('section',{className:'dp-home-section dp-home-offer'},h(Container,{api},
          h('div',{className:'dp-home-offer-grid'},
            h('div',null,
              field('shop.preheader','span','dp-home-eyebrow'),
              h('h2',null,field('shop.title','span'),field('shop.subtitle','span','dp-home-accent-line')),
              field('shop.text','p'),
              field('shop.heading','h3'),
              checkList(shop.features,'shop.features'),
              h('div',{className:'dp-home-actions'},
                h('button',{type:'button',className:'btn-cms',onClick:()=>api.setModal({type:'form',service:shopIndex>=0?api.localizedValue(`services.items.${shopIndex}.title`):''})},api.localizedValue('homeOverview.shop.buttonText'),' ↗'),
                h('a',{className:'dp-home-more',href:api.href('#pricing')},api.t('Pricing'),' →')
              )
            ),
            selectedDemo&&h('div',{className:'dp-home-demo'},
              h('div',{className:'dp-home-demo-tabs'},demos.map((demo,i)=>h('button',{key:i,type:'button','aria-pressed':demoIndex===i,onClick:()=>setActiveDemo(i)},api.localizedValue(`homeOverview.shop.demos.${i}.label`)))),
              h('a',{href:selectedDemo.url,target:'_blank',rel:'noopener noreferrer'},
                h('img',{src:mediaUrl(selectedDemo.image),alt:api.localizedValue(`homeOverview.shop.demos.${demoIndex}.title`)||'',loading:'lazy',decoding:'async'}),
                h('span',{className:'dp-home-demo-footer'},h('strong',null,api.localizedValue(`homeOverview.shop.demos.${demoIndex}.title`)),h('span',null,'↗'))
              )
            )
          ),
          h('div',{className:'dp-home-extras'},
            field('shop.extras.title','h3'),field('shop.extras.text','p'),
            h('div',{className:'dp-home-options'},(shop.extras?.items||[]).map((item,i)=>h('details',{key:i},
              h('summary',null,api.localizedValue(`homeOverview.shop.extras.items.${i}.title`)),
              field(`shop.extras.items.${i}.text`,'p')
            )))
          )
        )),
        h('section',{className:'dp-home-section dp-home-ai'},h(Container,{api},
          h('div',{className:'dp-home-ai-intro'},h('div',null,field('ai.preheader','span','dp-home-eyebrow'),
            h('h2',null,field('ai.title','span'),field('ai.subtitle','span','dp-home-accent-line'))),field('ai.text','p')),
          h('div',{className:'dp-home-grid dp-home-ai-cards'},(ai.items||[]).map((item,i)=>h('article',{className:'dp-home-service dp-home-ai-card',key:i},
            field(`ai.items.${i}.label`,'span','dp-home-ai-label'),
            field(`ai.items.${i}.title`,'h3'),field(`ai.items.${i}.text`,'p'),
            checkList(item.features,`ai.items.${i}.features`)
          ))),
          h('div',{className:'dp-home-ai-note'},h('div',null,field('ai.noteTitle','strong'),field('ai.noteText','p')),
            h('button',{type:'button',className:'btn-cms',onClick:()=>api.setModal({type:'form',service:aiIndex>=0?api.localizedValue(`services.items.${aiIndex}.title`):''})},api.localizedValue('homeOverview.ai.buttonText'),' ↗')),
          h('div',{className:'dp-home-actions'},h('a',{className:'dp-home-more',href:api.serviceHref('ai-integration-automation'),lang:api.lang==='lv'?'lv':'en',hrefLang:api.lang==='lv'?'lv':'en'},api.t('Learn more'),' →'),h('a',{className:'dp-home-more',href:api.href('#services')},api.t('Services'),' ↗'))
        )),
        h('section',{className:'dp-home-section dp-home-support'},h(Container,{api},
          h('div',{className:'dp-home-heading'},field('support.title','h2'),h('a',{href:api.href('#services')},api.t('Services'),' ↗')),
          h('div',{className:'dp-home-grid'},(support.items||[]).map((item,i)=>h('article',{className:'dp-home-service dp-home-support-card',key:i},
            icon(item.icon||'bi bi-stars'),field(`support.items.${i}.title`,'h3'),field(`support.items.${i}.text`,'p'),
            h('details',null,h('summary',null,api.localizedValue('homeOverview.support.label')),field(`support.items.${i}.body`,'p'),
              h('button',{type:'button',className:'dp-home-more',onClick:()=>api.setModal({type:'form',service:api.localizedValue(`homeOverview.support.items.${i}.title`)})},api.localizedValue('homeOverview.shop.buttonText'),' ↗'))
          ))),
          h('div',{className:'dp-home-actions'},h('a',{className:'dp-home-more',href:api.serviceHref('agency-white-label-partnerships'),lang:api.lang==='lv'?'lv':'en',hrefLang:api.lang==='lv'?'lv':'en'},api.t('Agency partnerships'),' →'))
        ))
      );
    }
    return {PreviewHero,HomeOverview,SocialLinks};
};
