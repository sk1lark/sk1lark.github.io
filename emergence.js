'use strict';

// Set the two words in ink, keeping the semantic heading as the fallback.
(() => {
  const title = document.getElementById('name');
  const hero = title.closest('.plate');
  const replay = hero.querySelector('.replay');
  const specimen = hero.querySelector('.specimen');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 680px)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const words = title.textContent.trim().split(/\s+/);
  const bayer = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  const clamp = n => Math.max(0, Math.min(1, n));
  const italic = i => i === 1 ? 'italic ' : '';
  let marks, mask, frame, animation, ripple, endTimer, start = -Infinity, unit;

  // Measure at the final size. Use optical spacing for each pair, including
  // the italic overhang. Pixel positions are sampled again only on resize.
  function compose() {
    const box = title.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const scale = Math.min(2, window.devicePixelRatio || 1, 2440 / box.width);
    const width = Math.round(box.width * scale);
    const height = Math.round(box.height * scale);
    if (frame && frame.width === width && frame.height === height) return;
    canvas.width = width;
    canvas.height = height;
    const fs = width / (compact.matches ? 3.2 : 5.05);
    const font = i => italic(i) + '400 ' + fs + 'px "EB Garamond",serif';
    const runs = words.map((word,i) => {
      ctx.font = font(i);
      let x=0;
      const glyphs = Array.from(word,(c,j)=>{
        if (j > 0) {
          const pair=word.slice(j-1,j+1);
          const advance=ctx.measureText(pair).width-ctx.measureText(c).width;
          const kern = {Ha:-.071,ay:-.058,yd:-.071,de:-.047,en:-.043,Pa:-.045,ar:-.043,rk:-.061};
          x+=advance+(kern[pair] ?? -.05)*fs;
        }
        return {x,c};
      });
      return {glyphs,w:x+ctx.measureText(word.slice(-1)).actualBoundingBoxRight};
    });
    const gap = .155*fs;
    const factor = compact.matches ? Math.min((width*.96)/runs[0].w,height/(fs*1.73)) : Math.min(width*.972/(runs[0].w+gap+runs[1].w),height/(fs*1.04));
    const center = compact.matches ? width/2 : (width-factor*(runs[0].w+gap+runs[1].w))/2;
    runs.forEach(({glyphs,w},i)=>{
      const left=compact.matches ? center-w*factor/2 - (i ? .12*width : 0) : center+(i?(runs[0].w+gap)*factor:0);
      const base=height/2 + factor*fs*(compact.matches ? (i ? .733 : -.076) : .224);
      ctx.save();
      ctx.translate(left,base);
      ctx.scale(factor,factor);
      ctx.font=font(i);
      // Mark the last name in the mask so descenders can cross the line break.
      ctx.fillStyle = i ? '#f00' : '#000';
      glyphs.forEach(g=>ctx.fillText(g.c,g.x,0));
      ctx.restore();
    });
    mask=ctx.getImageData(0,0,width,height).data;
    frame=ctx.createImageData(width,height);
    marks=[];
    unit=Math.max(1,Math.round(scale*box.width/(compact.matches?315:850)));
    for(let y=0;y<height;y+=unit) {
      for(let x=0;x<width;x+=unit) {
        let channel=-1;
        const rows=Math.min(height-y,unit), cols=Math.min(width-x,unit);
        // One motion path per dither cell, with the original antialiasing at the edge.
        for(let dy=0;dy<rows && channel<0;dy++) for(let dx=0;dx<cols;dx++) {
          const index=4*((y+dy)*width+x+dx);
          if(mask[index+3]) { channel=mask[index]; break; }
        }
        if(channel<0) continue;
        const u=x/width, v=y/height;
        const threshold=(bayer[((y/unit)%4)*4+(x/unit)%4]+.5)/16;
        const n=Math.sin(x*31.73+y*78.25)*13451.4;
        const seed=n-Math.floor(n);
        const row=compact.matches ? v*2-(channel>0 ? 1 : 0) : v;
        const mist=clamp(.5+(row-.69)*5.7+.54*Math.sin(8*u+row*3.2));
        const delay=.35*u+.1*v+.13*seed;
        marks.push({x,y,threshold,u,v,mist,delay,seed,rows,cols});
      }
    }
    if(marks.length) {
      paint(performance.now());
      title.classList.add('pixel-type');
    } else title.classList.remove('pixel-type');
  }

  function paint(now) {
    if (!frame) return;
    const t = (now - start)/1000;
    const age = ripple ? (now - ripple.time)/1000 : 2;
    const {width,height,data}=frame;
    data.fill(0);
    for (const m of marks) {
      let x=m.x, y=m.y, wave=0;
      if(t<1.5) {
        const arrival=clamp((t+.09-m.delay)/.72);
        if(!arrival) continue;
        const lift=(1-arrival)**3;
        x+=Math.round((m.seed-.5)*lift*height*.42);
        y+=Math.round(lift*height*(.14+.46*m.threshold));
        if(x<0||x>=width||y>=height) continue;
        wave=Math.max(1-arrival,clamp(1-Math.abs(t-.38-.78*m.u)*3.6));
      }
      if(age<1.22) {
        const dx=m.u-ripple.x,dy=(m.v-ripple.y)*height/width;
        const edge=Math.sqrt(dx*dx+dy*dy)-age*1.08;
        wave=Math.max(wave,clamp(1-Math.abs(edge)*7)*(1-age*.58));
      }
      const density=.38*m.mist+.55*wave;
      if(m.threshold < density) continue;
      const blue=clamp(m.mist*m.mist*.78+wave*1.85);
      const rows=Math.min(m.rows,height-y), cols=Math.min(m.cols,width-x);
      for(let dy=0;dy<rows;dy++) for(let dx=0;dx<cols;dx++) {
        const a=mask[4*((m.y+dy)*width+m.x+dx)+3];
        if (!a) continue;
        const i=4*((y+dy)*width+x+dx);
        data[i]=7+blue*11;
        data[i+1]=8+blue*44;
        data[i+2]=12+blue*221;
        data[i+3]=a;
      }
    }
    ctx.putImageData(frame,0,0);
  }
  function tick(now) {
    animation=null;
    paint(now);
    if(now-start<1500 || (ripple&&now-ripple.time<1220)) requestFrame();
  }
  function requestFrame() {
    if(!animation) animation=requestAnimationFrame(tick);
  }
  function unfold() {
    if(reduce.matches) return;
    start=performance.now();
    ripple=null;
    requestFrame();
    hero.classList.remove('opening','flutter');
    void hero.offsetWidth;
    hero.classList.add('opening');
    clearTimeout(endTimer);
    endTimer=setTimeout(()=>hero.classList.remove('opening'),2360);
  }
  function preference() {
    replay.hidden=reduce.matches;
    if(reduce.matches) {
      start=-Infinity;
      ripple=null;
      hero.classList.remove('opening','flutter');
      clearTimeout(endTimer);
      cancelAnimationFrame(animation);
      animation=null;
      paint(performance.now());
    }
  }
  if(ctx && 'actualBoundingBoxRight' in ctx.measureText('H')) {
    title.append(canvas);
    document.fonts.ready.then(()=>{
      compose();
      if('ResizeObserver' in window) new ResizeObserver(compose).observe(title);
      else window.addEventListener('resize', compose);
    });
    function refract(event) {
      if(reduce.matches) return;
      const box=title.getBoundingClientRect();
      ripple={x:(event.clientX-box.left)/box.width,y:(event.clientY-box.top)/box.height,time:performance.now()};
      requestFrame();
    }
    title.addEventListener('pointerenter',refract);
    title.addEventListener('pointerdown',refract);
  }
  specimen.addEventListener('pointerenter',()=>{
    if (!reduce.matches && !hero.classList.contains('opening')) hero.classList.add('flutter');
  });
  specimen.addEventListener('animationend',e=>{
    if(e.animationName==='flutter') hero.classList.remove('flutter');
  });
  replay.addEventListener('click', unfold);
  reduce.addEventListener('change',preference);
  preference();
  if(!location.hash && scrollY<10) unfold();
})();

// Each clipping moves at a different depth. No continuous render loop.
(() => {
  const cover = document.querySelector('.plate');
  const pieces = Array.from(cover.querySelectorAll('.float'));
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer:fine)');
  const offsets = [7, 13, 9];
  let frame = 0;
  function reset() {
    cancelAnimationFrame(frame);
    for (const element of pieces) element.style.removeProperty('translate');
  }
  cover.addEventListener('pointermove',event=>{
    if(!motion.matches || event.pointerType!=='mouse') return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const bounds=cover.getBoundingClientRect();
      const x=(event.clientX-bounds.left)/bounds.width-.5;
      const y=(event.clientY-bounds.top)/bounds.height-.5;
      pieces.forEach((piece,i)=>{
        piece.style.translate=(x*offsets[i])+'px '+(y*offsets[i])+'px';
      });
    });
  });
  cover.addEventListener('pointerleave',reset);
  motion.addEventListener('change', reset);
})();

// The indexed covers respond to the list as well as to direct hover.
(() => {
  const section=document.getElementById('writing');
  const shelf=section.querySelector('.shelf');
  const links=[...section.querySelectorAll('[data-book]')];
  const covers=shelf.querySelectorAll('.jacket');
  function choose(item) {
    shelf.classList.toggle('tracking',!!item);
    links.forEach(link=>{
      const distance=item ? Math.abs(+item.dataset.book - +link.dataset.book) : Infinity;
      link.classList.toggle('current',distance===0);
      link.classList.toggle('near',distance===1);
      link.classList.toggle('next',distance===2);
    });
  }
  covers.forEach((cover,i)=>cover.style.setProperty('--i',i));
  links.forEach(link=>{
    link.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse') choose(link)});
    link.addEventListener('focus',()=>choose(link));
  });
  section.addEventListener('pointerleave',()=>choose(null));
  section.addEventListener('focusout',event=>{if(!section.contains(event.relatedTarget)) choose(null)});
  if('IntersectionObserver' in window) {
    const io=new IntersectionObserver(entries=>{
      if(entries.some(x=>x.isIntersecting)) {
        shelf.classList.add('arrived');
        io.disconnect();
      }
    });
    io.observe(shelf);
  }
})();

function openCredits() {
  if(location.hash==='#photographs') document.getElementById('photographs').open=true;
}
window.addEventListener('hashchange',openCredits);
openCredits();
