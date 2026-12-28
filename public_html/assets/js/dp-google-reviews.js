/* DigitalPulse homepage Google Reviews — React 18 / existing Swiper 11. */
(() => {
  'use strict';
  const configEl = document.getElementById('dp-google-reviews-config');
  if (!configEl || !window.React) return;
  let config;
  try { config = JSON.parse(configEl.textContent); } catch (_) { return; }
  const {createElement: h, useEffect, useRef, useState} = React;
  const copy = config.copy;
  if (!copy || !copy.title) return;
  const manualLabels = {
    en:'Direct customer feedback',lv:'Tiešās klientu atsauksmes',ru:'Отзывы, полученные напрямую',
    fr:'Avis reçus directement',es:'Opiniones recibidas directamente',de:'Direktes Kundenfeedback',
    pl:'Opinie otrzymane bezpośrednio',lt:'Tiesiogiai gauti klientų atsiliepimai',et:'Otse saadud klientide tagasiside',
    da:'Direkte kundefeedback',no:'Direkte tilbakemeldinger fra kunder',sv:'Direkt kundfeedback',
    fi:'Suoraan saatu asiakaspalaute',is:'Bein endurgjöf viðskiptavina'
  };
  const external = {target: '_blank', rel: 'noopener noreferrer'};
  const safeUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : '';
    } catch (_) { return ''; }
  };
  const fallback = safeUrl(config.reviewUrl);
  if (!fallback) return;

  function link(label, href, className) {
    return href ? h('a', {...external, href, className}, label) : null;
  }

  function Stars({rating}) {
    const value = Math.max(0, Math.min(5, Number(rating) || 0));
    return h('span', {className:'dpr-stars-display', role:'img', 'aria-label':value+' / 5'},
      h('span', {'aria-hidden':'true'}, '★★★★★'),
      h('span', {'aria-hidden':'true', className:'dpr-stars-fill', style:{width:(value*20)+'%'}}, '★★★★★')
    );
  }

  function DefaultAvatar() {
    return h('span',{className:'dpr-avatar dpr-avatar-default','aria-hidden':'true'},
      h('svg',{viewBox:'0 0 24 24',fill:'currentColor',focusable:'false'},
        h('circle',{cx:12,cy:8,r:4}),
        h('path',{d:'M4.5 20a7.5 7.5 0 0 1 15 0v1h-15z'})
      )
    );
  }

  function ReviewCard({review}) {
    const author = review.authorAttribution || {};
    const [photoFailed,setPhotoFailed] = useState(false);
    const photoUrl = safeUrl(author.photoUri);
    const translated = review.originalText?.text && review.text?.text &&
      review.originalText.languageCode !== review.text.languageCode;
    const text = review.text?.text || review.originalText?.text || '';
    const authorName = author.displayName || '';
    const authorUrl = safeUrl(author.uri);
    const reviewUrl = safeUrl(review.googleMapsUri);
    const reportUrl = safeUrl(review.flagContentUri);
    return h('article', {className:'dpr-card'},
      h('div', {className:'dpr-review-author'},
        photoUrl && !photoFailed
          ? h('img',{className:'dpr-avatar',src:photoUrl,alt:'',loading:'lazy',referrerPolicy:'no-referrer',onError:()=>setPhotoFailed(true)})
          : h(DefaultAvatar),
        h('div', null,
          authorName && (authorUrl ? link(authorName, authorUrl, 'dpr-name') : h('strong',{className:'dpr-name'},authorName)),
          review.relativePublishTimeDescription && h('div',{className:'dpr-muted'},review.relativePublishTimeDescription)
        )
      ),
      h('div', {className:'dpr-rating-line'}, h(Stars,{rating:review.rating}), h('span',null,String(review.rating || '')+' / 5')),
      text && h('p',{className:'dpr-review-text',lang:review.text?.languageCode || review.originalText?.languageCode || undefined},text),
      translated && h('details',{className:'dpr-original'},h('summary',null,copy.translated+' · '+copy.original),
        h('p',{lang:review.originalText.languageCode},review.originalText.text)),
      h('div',{className:'dpr-review-links'}, link(copy.read,reviewUrl), link(copy.report,reportUrl))
    );
  }

  function ReviewModal({writeUrl}) {
    const dialog = useRef(null);
    const trigger = useRef(null);
    const textarea = useRef(null);
    const [rating,setRating] = useState(0);
    const [text,setText] = useState('');
    const [status,setStatus] = useState('');
    function open() {
      if (!dialog.current?.showModal) {
        window.open(writeUrl,'_blank','noopener,noreferrer');
        return;
      }
      dialog.current.showModal();
    }
    async function copyText() {
      if (!text.trim()) {
        setStatus(copy.empty);
        textarea.current?.focus();
        return;
      }
      try {
        await navigator.clipboard.writeText(text.trim());
        setStatus(copy.copied);
      } catch (_) {
        textarea.current?.focus();
        textarea.current?.select();
        setStatus(copy.copyError);
      }
    }
    return h(React.Fragment,null,
      h('button',{ref:trigger,type:'button',className:'btn-cms dpr-add',onClick:open},
        h('i',{className:'bi bi-pencil-square','aria-hidden':'true'}), copy.add),
      h('dialog',{ref:dialog,className:'dpr-dialog','aria-labelledby':'dpr-modal-title',
        onClose:()=>trigger.current?.focus(),
        onClick:e=>{ if(e.target===dialog.current) dialog.current.close(); }},
        h('div',{className:'dpr-dialog-inner'},
          h('button',{className:'dpr-close',type:'button','aria-label':copy.close,onClick:()=>dialog.current.close()},'×'),
          h('div',{className:'dpr-business'},'SIA Kalns RTL · DigitalPulse'),
          h('h2',{id:'dpr-modal-title'},copy.modal),
          h('fieldset',{className:'dpr-fieldset'},
            h('legend',null,copy.rating),
            h('div',{className:'dpr-star-picker'},[1,2,3,4,5].map(n=>
              h('label',{key:n},
                h('input',{type:'radio',name:'dpr-rating',value:n,checked:rating===n,onChange:()=>setRating(n),'aria-label':n+' / 5'}),
                h('span',{'aria-hidden':'true',className:n<=rating?'is-selected':''},'★')
              )
            ))
          ),
          h('label',{htmlFor:'dpr-review-text'},copy.message),
          h('textarea',{ref:textarea,id:'dpr-review-text',rows:5,maxLength:5000,value:text,
            placeholder:copy.placeholder,onChange:e=>{setText(e.target.value);setStatus('');}}),
          h('button',{type:'button',className:'dpr-secondary dpr-copy',onClick:copyText},
            h('i',{className:'bi bi-copy','aria-hidden':'true'}),copy.copy),
          h('p',{className:'dpr-status',role:'status','aria-live':'polite'},status),
          link(copy.publish,writeUrl,'btn-cms dpr-publish'),
          h('p',{className:'dpr-muted dpr-hint'},copy.hint)
        )
      )
    );
  }

  function ReviewSlider({reviews}) {
    const slider = useRef(null);
    const prev = useRef(null);
    const next = useRef(null);
    const pages = useRef(null);
    useEffect(()=>{
      if (!slider.current || !window.Swiper || reviews.length < 2) return;
      const instance = new window.Swiper(slider.current,{
        slidesPerView:1, spaceBetween:16, watchOverflow:true, grabCursor:true,
        breakpoints:{700:{slidesPerView:2,spaceBetween:20},1100:{slidesPerView:3,spaceBetween:24}},
        pagination:{el:pages.current,clickable:true},
        navigation:{prevEl:prev.current,nextEl:next.current},
        a11y:{enabled:true,prevSlideMessage:copy.prev,nextSlideMessage:copy.next},
        keyboard:{enabled:true,onlyInViewport:true}
      });
      return ()=>instance.destroy(true,true);
    },[reviews]);
    function fallbackScroll(direction) {
      if (window.Swiper && slider.current?.swiper) return;
      slider.current?.querySelector('.swiper-wrapper')?.scrollBy({left:direction*slider.current.clientWidth,behavior:'smooth'});
    }
    return h(React.Fragment,null,
      h('div',{className:'swiper dpr-swiper',ref:slider},
        h('div',{className:'swiper-wrapper'},reviews.map((review,i)=>
          h('div',{className:'swiper-slide',key:review.name||i},h(ReviewCard,{review}))
        ))
      ),
      reviews.length>1 && h('div',{className:'dpr-slider-controls'},
        h('button',{className:'dpr-arrow',ref:prev,type:'button','aria-label':copy.prev,onClick:()=>fallbackScroll(-1)},'←'),
        h('div',{className:'dpr-pages',ref:pages}),
        h('button',{className:'dpr-arrow',ref:next,type:'button','aria-label':copy.next,onClick:()=>fallbackScroll(1)},'→')
      )
    );
  }

  window.DigitalPulseReviews = function DigitalPulseReviews({api}) {
    const section = useRef(null);
    const [active,setActive] = useState(false);
    const [attempt,setAttempt] = useState(0);
    const [result,setResult] = useState({state:'idle'});
    const locale = api.lang || config.lang || 'en';

    useEffect(()=>{
      if (!config.enabled || !section.current) return;
      if (!('IntersectionObserver' in window)) { setActive(true); return; }
      const observer = new IntersectionObserver(entries=>{
        if(entries.some(e=>e.isIntersecting)){ setActive(true); observer.disconnect(); }
      });
      observer.observe(section.current);
      return ()=>observer.disconnect();
    },[]);

    useEffect(()=>{
      if (!active || !config.enabled) return;
      const controller = new AbortController();
      const url = new URL(location.href);
      url.search = ''; url.hash = '';
      url.searchParams.set('api','google-reviews');
      url.searchParams.set('lang',locale);
      setResult({state:'loading'});
      fetch(url,{signal:controller.signal,credentials:'same-origin',cache:'no-store'})
        .then(response=>{if(!response.ok)throw Error('Review source unavailable'); return response.json();})
        .then(data=>{
          if(controller.signal.aborted)return;
          setResult(data.ok&&data.enabled&&data.place ? {state:'ready',place:data.place} : {state:'unavailable'});
        })
        .catch(()=>{if(!controller.signal.aborted)setResult({state:'error'});});
      return ()=>controller.abort();
    },[active,attempt,locale]);

    const place = result.place || {};
    const reviews = Array.isArray(place.reviews) ? place.reviews : [];
    const mapsUrl = safeUrl(place.googleMapsLinks?.reviewsUri) || safeUrl(place.googleMapsLinks?.placeUri) || fallback;
    const writeUrl = safeUrl(place.googleMapsLinks?.writeAReviewUri) || fallback;
    const rating = Number(place.rating);
    const count = Number(place.userRatingCount);
    const manual = Array.isArray(api.data?.settings?.customerReviews?.items)
      ? api.data.settings.customerReviews.items : [];
    return h('section',{id:'google-reviews',className:'section dpr-section',ref:section,'aria-labelledby':'dpr-title'},
      h('div',{className:api.data?.settings?.theme?.grid || 'container'},
        h('div',{className:'dpr-shell'},
          h('header',{className:'dpr-header'},
            h('div',null,h('h2',{id:'dpr-title'},copy.title),h('p',null,copy.intro)),
            h('div',{className:'dpr-actions'},link(copy.read,mapsUrl,'dpr-secondary'),h(ReviewModal,{writeUrl}))
          ),
          manual.length > 0 && h('div',{className:'dpr-manual'},
            h('h3',null,manualLabels[locale] || manualLabels.en),
            h('div',{className:'dpr-manual-grid'},manual.map((review,i)=>{
              const translation=typeof review.translations?.[locale]==='string'?review.translations[locale].trim():'';
              return h('article',{className:'dpr-card',key:i},
                h('div',{className:'dpr-review-author'},
                  h(DefaultAvatar),
                  h('div',null,h('strong',{className:'dpr-name'},review.name),review.company && h('div',{className:'dpr-muted'},review.company))
                ),
                review.rating>0 && h('div',{className:'dpr-rating-line'},h(Stars,{rating:review.rating})),
                h('p',{className:'dpr-review-text',lang:translation?locale:review.language||undefined},translation||review.text),
                translation && h('details',{className:'dpr-original'},h('summary',null,(config.manualTranslationLabel||'Translation')+' · '+copy.original),h('p',{lang:review.language||undefined},review.text))
              );
            }))
          ),
          h('div',{className:'dpr-feed'},
            h('div',{className:'dpr-feed-header'},
              h('div',null,h('span',{className:'dpr-attribution',translate:'no'},'Google Maps'),
                place.displayName?.text && h('div',{className:'dpr-muted'},place.displayName.text)),
              rating>0 && h('div',{className:'dpr-summary'},
                h('strong',null,new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(rating)),
                h(Stars,{rating}),
                count>0 && h('span',{className:'dpr-muted'},new Intl.NumberFormat(locale).format(count)+' '+copy.ratings))
            ),
            reviews.length ? h(React.Fragment,null,h(ReviewSlider,{reviews}),
              h('p',{className:'dpr-muted dpr-order'},copy.order))
              : h('div',{className:'dpr-empty',role:'status'},
                  h('i',{className:'bi bi-chat-square-text','aria-hidden':'true'}),
                  h('span',null,result.state==='loading'||(config.enabled && result.state==='idle')?copy.loading:copy.unavailable),
                  result.state==='error' && h('button',{type:'button',className:'dpr-secondary',onClick:()=>setAttempt(n=>n+1)},copy.retry)),
            Array.isArray(place.attributions)&&place.attributions.map((a,i)=>
              h('div',{key:i,className:'dpr-muted'},safeUrl(a.providerUri)?link(a.provider,safeUrl(a.providerUri)):a.provider)),
            h('div',{className:'dpr-policy'},link(copy.policy,'https://support.google.com/contributionpolicy/answer/7400114'))
          )
        )
      )
    );
  };
})();
