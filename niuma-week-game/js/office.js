// 卷卷科技夜班。整幅画用同一个坐标系，窗外楼群和桌面纸张只重复定义一次。
(() => {
  const tower = (x, y, w, tone, lights) => `
    <g transform="translate(${x} ${y})">
      <path fill="${tone}" d="M0 500V0h${w}v500z"/>
      <path fill="#121b30" opacity=".38" d="M0 0h${w * .22}v500H0z"/>
      <path fill="url(#jj-${lights})" d="M6 6h${w - 12}v400H6z"/>
    </g>`;
  const skyline = [
    [12,236,80],[86,180,66],[172,268,54],[226,300,92],[328,242,70],[417,180,54],
    [493,266,65],[580,227,63],[670,150,71],[751,238,78],[817,162,90],[920,214,83]
  ].map(([x,y,w]) => tower(x, y, w, '#b76157', 'far')).join('');
  const foreground = [
    [0,291,114],[123,252,82],[211,368,60],[270,334,111],[387,308,70],
    [720,333,93],[816,235,97],[918,101,97]
  ].map(([x,y,w], i) => tower(x,y,w,i % 2 ? '#423849' : '#333246',i % 2 ? 'neon' : 'near')).join('');
  const files = Array.from({length: 12}, (_,i) => {
    const x = [0, -8, -1, 3, -3][i%5], y = 578-i*9;
    return `<use href="#jj-file" x="${x}" y="${y}" fill="${i===3 || i===10 ? '#e26b3d' : i%3 ? '#c69973' : '#f5cb90'}"/>`;
  }).join('');
  document.querySelector('.office-art').innerHTML = `
  <svg viewBox="0 0 1000 788" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="jj-sky" x2="0" y2="1">
        <stop stop-color="var(--sky,#453859)"/><stop offset=".35" stop-color="var(--sky-mid,#ef7851)"/>
        <stop offset=".68" stop-color="var(--sky-low,#ffb055)"/><stop offset="1" stop-color="#d66b51"/>
      </linearGradient>
      <linearGradient id="jj-glass" x2=".15" y2="1">
        <stop stop-color="#985d56"/><stop offset=".25" stop-color="#4e4150"/><stop offset="1" stop-color="#222738"/>
      </linearGradient>
      <linearGradient id="jj-desk" x2="0" y2="1">
        <stop stop-color="#9b5843"/><stop offset="1" stop-color="#402c34"/>
      </linearGradient>
      <linearGradient id="jj-edge"><stop stop-color="#1a1a2a"/><stop offset="1" stop-color="#353045"/></linearGradient>
      <linearGradient id="jj-coat" x2="1" y2=".6">
        <stop stop-color="#fff3c6"/><stop offset=".6" stop-color="#f5b978"/><stop offset="1" stop-color="#bc6451"/>
      </linearGradient>
      <radialGradient id="jj-haze"><stop stop-color="#fff4a5" stop-opacity=".7"/><stop offset="1" stop-color="#ff9e47" stop-opacity="0"/></radialGradient>
      <pattern id="jj-far" width="17" height="15" patternUnits="userSpaceOnUse"><path fill="#ffd181" opacity=".46" d="M1 3h9v3H1z"/></pattern>
      <pattern id="jj-near" width="43" height="55" patternUnits="userSpaceOnUse">
        <path fill="#f59556" d="M1 1h11v6H1zM29 1h11v6H29zM15 14h10v6H15zM1 40h11v6H1zM15 40h10v6H15z"/>
        <path fill="#646073" d="M15 1h10v6H15zM1 27h11v6H1zM29 27h11v6H29zM29 40h11v6H29z"/>
      </pattern>
      <pattern id="jj-neon" width="42" height="77" patternUnits="userSpaceOnUse">
        <path fill="#ffc26e" d="M2 23h38v4H2zM2 34h18v4H2zM2 67h38v4H2z"/>
        <path fill="#865453" d="M2 1h38v5H2zM2 12h38v5H2zM22 34h18v4H22zM2 45h38v4H2zM2 56h38v4H2z"/>
      </pattern>
      <pattern id="jj-print" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><circle r="1.05" cx="2.5" cy="2.5" fill="#1b162a" opacity=".55"/></pattern>
      <pattern id="jj-rib" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(26)"><path stroke="#241f31" opacity=".38" stroke-width="2" d="M3 0v7"/></pattern>
      <path id="jj-file" stroke="#1b1c29" stroke-width="2.8" stroke-linejoin="round" d="M740 18l26-20 145-5 19 10-32 20-158 6z"/>
      <path id="jj-curl" fill="none" stroke="currentColor" stroke-width="8" d="M0 22a20 20 0 1 1 40 0 13 13 0 1 1-26 0 6 6 0 1 1 12 0"/>
    </defs>
    <!-- 远处高架桥、楼顶水箱与晚霞 -->
    <path fill="url(#jj-sky)" d="M0 0h1000v516H0z"/>
    <circle fill="url(#jj-haze)" cx="345" cy="198" r="252"/>
    <circle fill="#ffe598" cx="345" cy="198" r="94"/>
    <path fill="#ffe6a6" opacity=".61" d="M108 192l145-6 86 5-100 3zm174 45 139-5 91 5-103 2zm295-100 157-12 137 6-112 3zm-393-6 91-4 21 4zm662 66 82-6 72 3v3z"/>
    <path fill="#ffe7ab" opacity=".86" d="M440 136l151-45 3 3-105 31z"/>
    <path fill="#514055" d="M736 161l23 5 13-22 11 1-5 23 21 3 6-4 5 1-4 9-41 1z" transform="translate(117 -29) scale(.65)"/>
    <path fill="#ca6a57" d="M0 319l110-43 48 10 145-8 4 32 110-40 101 32 128-12 205-48 149 20v267H0z"/>
    ${skyline}
    <path fill="#623e4b" d="M68 283V121h41v27h22v135zm313 52v-72h15v-28h7v28h34v80zm331-18V207h13v-50h12v-15h12v15h12v50h11v126z"/>
    <path fill="none" stroke="#4c3243" stroke-width="3" d="M743 152V88m-13 65v-22M854 253V173h22v70m-147-49h31M139 263V198h49v60"/>
    <path fill="#48374b" d="M138 213h49v38h-49zm706-42 22-14 22 14v30h-44z"/>
    <circle r="4" cx="743" cy="91" fill="#ff5748"/>
    ${foreground}
    <path fill="#212538" d="M0 390l424-22 576 14v217H0z"/>
    <path fill="#e89b63" d="M230 384h43v5h-43zm75-4h27v5h-27zm474 14h55v4h-55zm67 0h15v4h-15zm38 0h68v4h-68z"/>
    <path fill="url(#jj-print)" d="M0 0h1000v450H0z" opacity=".44"/>
    <!-- 百叶窗与暖光镶边 -->
    <g fill="#141b2a">
      <path d="M0 0h1000v38L0 100zM0 458l1000-31v161H0zM116 0h31l16 481h-35zM462 0h19l4 450h-20zM789 0h32l-9 460h-33zM966 0h17l-18 460h-17z"/>
      <path d="M0 115l1000-62v15L0 134zm0 36 1000-61v7L0 162zM0 198l1000-62v3L0 202z" opacity=".79"/>
      <path d="M0 306l1000-47v10L0 317z"/>
    </g>
    <path d="M147 144l9 246m325-291 4 159m301-152-5 195m-631 159 638-19" fill="none" stroke="#ffb562" stroke-width="4"/>
    <path d="M150 95l667-44M20 133l980-65M142 160l652-51" fill="none" stroke="#bd664e" stroke-width="2"/>
    <g stroke="#171b2b" fill="none" stroke-width="4"><path d="M224 74v153q-7 12 0 14t0-14M234 74v117"/><path d="M865 20v193q0 7 7 0V20"/></g>
    <!-- 转椅与衣领 -->
    <g stroke="#151b27" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#342d40" d="M599 547l46-173q3-29 84-35l73-5q46-2 39 49l-37 219z"/>
      <path fill="#242434" d="M648 555l56-191q7-19 88-21 36 0 31 37l-49 236z"/>
      <path fill="none" stroke="#865153" stroke-width="4" d="M720 355l79-8q32-2 25 38l-17 66"/>
      <path fill="#e7ba8c" d="M428 568q0-129 86-146l105-8q81 1 94 94l10 105H459z"/>
      <path fill="#86545a" stroke="none" d="M578 460q64 41 41 129l86 17-6-79-44-83z"/>
      <path fill="#cb5741" d="M511 489l22-18 36 12-19 21 15 97h-63l26-96z"/>
      <path fill="#ffde9c" d="M530 467l-31 45-29-69 48-13zm7 0 30 42 74-71-80-26z"/>
      <path fill="#c5a083" d="M612 513l19 13-10 67-24-3z" stroke-width="4"/>
      <path fill="#354858" d="M617 452l-16 89 10 3 28-107z" stroke-width="3"/>
      <path fill="#f3d5a5" d="M586 536l46 8-8 57-45-4z" stroke-width="4"/>
      <path fill="#df6044" stroke="none" d="M587 537l43 7-2 10-43-6z"/>
      <!-- 牛角、耳朵，垂着的黑眼圈 -->
      <path fill="#3d3040" d="M477 284q-74-59-126-27c-9 48 57 89 119 56z"/>
      <path fill="#d06a52" d="M435 290q-36-25-70-19 33 40 70 19z" stroke-width="4"/>
      <path fill="#f1a855" d="M478 265c-64-9-97-57-65-116 7 37 39 51 89 60z"/>
      <path fill="#ffe6a2" stroke="none" d="M414 165q8 38 70 48l-14 20q-54-11-56-68z"/>
      <path fill="url(#jj-coat)" d="M419 372q-8-69 20-120c28-56 86-78 147-72 74 7 122 58 124 136 6 93-59 152-157 154-90 2-131-35-134-98z"/>
      <path fill="#f8d695" stroke="none" d="M425 355q-7-164 135-169-82 17-91 97z"/>
      <path fill="#342a34" d="M569 183l-17-34 43 23-5-29q19 6 45 46c58 27 90 84 65 178-32 13-70-11-64-53q0-19-20-37c-24-20-17-45-58-52l-34-4 26-18-39 2q28-30 58-22z"/>
      <path fill="#554152" stroke="none" d="M611 174q19 11 26 36l-73-14 31-4-19-23 36 23z"/>
      <path fill="#342d40" d="M661 283c24-30 82-44 121-23-4 52-48 78-104 61"/>
      <path fill="#e58467" d="M695 296q30-23 69-26-23 42-69 26z" stroke-width="4"/>
      <path fill="#efa257" d="M631 228q63-28 68-82c46 48 10 120-35 123z"/>
      <path fill="#ffe39b" stroke="none" d="M642 229q52-23 59-68 16 50-43 84z"/>
      <path fill="#51313b" stroke="none" opacity=".33" d="M431 325q14 42 47 23l-9-31zm107-8q20 48 61 22l-2-37z"/>
      <path fill="#fff3c8" d="M430 310q3 32 37 28 21-2 22-37zm105-6q5 38 42 30 27-6 25-41z"/>
      <path stroke-width="4" fill="#191c27" d="M439 310l21-4q6 23-8 24t-13-20zm106-7 21-3q4 24-8 25t-13-22z"/>
      <path fill="none" d="M425 309l67-9m38 3 79-10m-122-23q-5 11-42 12m94-16q27 10 55-4"/>
      <path fill="none" stroke-width="3" d="M443 344l15 1m102-3q21 3 34-4m-41 11 12 2"/>
      <path fill="url(#jj-print)" stroke="none" d="M613 342c25 23 57 38 85 20-3 31-58 86-103 90z"/>
      <path fill="#ef916c" d="M399 391q-4-50 99-51 96-5 108 59c9 53-59 71-123 63-54-6-94-25-84-71z"/>
      <path fill="#ffb480" stroke="none" d="M404 395q4-45 97-50 47 0 67 18-103-16-157 49z"/>
      <path fill="#5e3641" stroke="none" d="M432 383c-4-16 17-17 20 1s-16 23-20-1zm97 3c3-20 26-16 21 3s-25 14-21-3z"/>
      <path fill="none" stroke-width="5" d="M475 428q20-4 41 0"/>
      <path fill="none" stroke="#aa4d43" stroke-width="3" d="M611 358l-3 9m14-12-4 11m15-12-4 12"/>
      <path fill="#fff7c5" d="M704 336q-15 30-13 37c3 18 29 11 23-5z" stroke-width="3"/>
      <!-- 斜射的暖光 -->
      <path fill="#fff0ad" stroke="none" d="M429 283q25-85 106-92l-17 13q-50 6-89 79z"/>
      <path fill="none" stroke="#ffcf73" stroke-width="4" d="M401 239q-19-27 4-76m300-19q29 26 12 73m-2 37q39-12 63-1"/>
    </g>
    <!-- 电脑、稿纸、马克杯 -->
    <path fill="url(#jj-desk)" stroke="#171c2a" stroke-width="8" d="M0 568l1000-28v259H0z"/>
    <path fill="#161928" d="M21 682l979-54v159H0z"/>
    <path fill="#312434" d="M119 655L976 568v45l-211 35-511 31z"/>
    <g stroke="#151b27" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#f0c194" d="M635 475q35-27 65 7 45 50 13 104l-67 17-26-76"/>
      <path fill="#ad665a" stroke="none" d="M692 525l19-6q29 45 0 65l-37 10z"/>
      <path fill="#ffdf9f" d="M621 531l67-11 10 59-43 22z"/>
      <path fill="#b6684a" d="M625 553l-106 19 15 42 135-20z"/>
      <path fill="#282433" d="M523 567l-39 20 8 30 60-3 6-44z"/>
      <path fill="none" stroke="#846256" stroke-width="4" d="M513 589l-4 23"/>
      <path fill="#514450" d="M166 590l268-26 181 43-4 16-347 37-75-20z"/>
      <path fill="#aa7660" d="M232 603l189-34 194 38-339 37z" stroke-width="4"/>
      <path fill="#1d2031" stroke="none" d="M416 596l82-6 73 15-123 12z"/>
      <path fill="#272636" d="M160 395l289 32 40 202-284 28z"/>
      <path fill="url(#jj-glass)" d="M143 399q-3-15 13-13l285 30q12 0 15 13l26 193-287 31z"/>
      <path fill="none" stroke="#f1a363" stroke-width="4" d="M154 391l284 30q10 1 12 12l7 52"/>
      <path fill="url(#jj-print)" stroke="none" d="M151 393l289 33-212 88z"/>
      <path fill="#ffb45d" stroke-width="3" d="M377 461l-7 70 52-3 16-57z"/>
      <path fill="none" stroke="#8e493d" stroke-width="3" d="M387 480l31 4m-32 5 19 2m-20 7 23 3"/>
      <path fill="#202334" d="M171 642l314-23 129-7-3 13-136 20-263 23z"/>
      <path fill="none" stroke="#936459" stroke-width="3" d="M190 646l280-22m-2 12 28-3"/>
      <g transform="translate(284 508) skewX(10)" color="#d59d71"><use href="#jj-curl"/><use href="#jj-curl" x="28"/></g>
      <path fill="#231f2b" d="M740 573h200v58l-185-1z"/>
      ${files}
      <g transform="rotate(-5 815 474)">
        <path fill="#eccc91" stroke-width="4" d="M738 498l31-29 149 7-19 24z"/>
        <path fill="#e05035" d="M760 474l28 1-23 31-1-18-14 4z" stroke-width="2"/>
        <path stroke="#805148" stroke-width="2" d="M795 480l93 3m-101 4 64 2"/>
      </g>
      <path fill="#b8684c" stroke-width="4" d="M829 526l42 3-5 41-41-4z"/>
      <path fill="#e8a553" stroke="none" d="M831 528l37 3-4 30-36-2z"/>
      <ellipse fill="#1a1d2a" cx="703" cy="644" rx="93" ry="13" stroke="none"/>
      <path fill="none" stroke-width="18" d="M757 563c72-16 66 47 1 50"/>
      <path fill="none" stroke="#e0ad7b" stroke-width="9" d="M757 563c72-16 66 47 1 50"/>
      <path fill="#f9deb0" d="M665 546q46-22 106-4l-6 85q-4 21-87 16z"/>
      <path fill="#ba7155" stroke="none" d="M730 559l36-13-5 81q0 9-42 12z"/>
      <path fill="#703933" d="M667 546q51 12 101-3" stroke-width="5"/>
      <path fill="none" stroke="#a04234" stroke-width="6" d="M684 574l3 41m2-18 21-24-9 14 20 24"/>
      <path fill="none" stroke="#ffe5b4" stroke-width="5" d="M694 526q16-11 3-21t1-25m21 44q14-9 2-22" class="steam"/>
      <path fill="#ebbd83" stroke-width="4" d="M584 658l104 3 72 40-159 14-69-36z"/>
      <path fill="#ac6145" stroke-width="3" d="M521 671l151-12 49 39-145 14z"/>
      <path fill="#ffe1a6" stroke-width="4" d="M527 664l136-9 49 35-141 11z"/>
      <path stroke="#866050" stroke-width="3" d="M576 670l81-5m-73 11 50-4m-41 10 64-5"/>
      <path stroke="#1c2230" stroke-width="10" d="M690 671l-87 29"/>
      <path fill="#ffc072" d="M694 669l-22 2 8 9z" stroke-width="2"/>
    </g>
    <!-- 前景文件架与杯中的笔 -->
    <path fill="#121a29" d="M847 794l24-219 112-19 17 231zM0 511l111 31 45 231H0z"/>
    <path stroke="#151b27" stroke-width="12" d="M918 591l-26-193m41 188 14-203m-20 197 63-173"/>
    <path stroke="#dd9652" stroke-width="4" d="M886 411l18 128m36 0 5-142m-69 189-14 110"/>
    <path fill="#232537" d="M880 592l101-18-17 129-101 32z"/>
    <path fill="url(#jj-rib)" d="M863 701l22-108 105-15-12 123z"/>
    <path fill="#171b29" d="M0 720l448-15 52 86H0z"/>
    <path fill="#c57352" d="M201 703l275-30-76 19zM780 659l74-10-5 11z"/>
  </svg>`;
})();

// 窗外随时段换光，前景由事件内容选择。与封面共用百叶窗、写字楼和卷卷标记。
window.OfficeScene = (st, ev) => {
  const title = ev ? window.Engine.eventTitle(st,ev) : "";
  const evening = st.slotIdx >= 4 || /深夜|凌晨|夜里/.test(title);
  const mood = evening ? "night" : st.slotIdx === 3 ? "dusk" : "day";
  const meeting = ev && (window.Engine.isDailyBoss(ev) || ev.series === "meeting" || /会议|开会|汇报/.test(title));
  const rest = ev && (ev.series === "fish" || /午饭|食堂|午休|咖啡|茶水间/.test(title));
  const view = !ev ? "" : meeting ? `
    <path d="M97 79q-1-20 8-20h23q7 0 6 20m95 0q0-20 8-20h23q8 0 6 20" fill="#865451"/>
    <path d="M147 15h77v49h-77z" fill="#f7d99e"/>
    <path d="M141 12h88v5h-88zM180 65h9v14h-9z"/>
    <path d="M157 53l14-13 9 5 20-17m-8 0h8v7" fill="none" stroke="#c45335" stroke-width="3.5"/>
    <path d="M198 52h5V42h-5zm9 0h6V33h-6z" stroke="none" fill="#39505e"/>
    <path d="M78 97l40-21h137l47 21z" fill="#b17050"/>
    <path d="M138 105V89q0-6 8-6h27q10 0 9 8v14m22 1V89q0-6 8-6h27q10 0 9 8v14"/>
  ` : rest ? `
    <ellipse cx="177" cy="86" rx="63" ry="8"/>
    <path d="M204 50q39-5 31 16-4 13-32 9" stroke-width="6" fill="none"/>
    <path d="M139 43h76l-7 35q-9 15-31 13t-29-13z" fill="#ffe0aa"/>
    <ellipse cx="177" cy="44" rx="38" ry="6" fill="#633732"/>
    <path d="M149 51q4 36 31 36l-22-5z" fill="#c8795a" stroke="none"/>
    <path d="M168 33q6-7-1-13t2-14m16 24q5-5-1-10t2-9" stroke="#fff3cc" fill="none" stroke-width="3"/>
    <path d="M165 66q11 10 21-1" fill="none" stroke="#ac583b" stroke-width="4"/>
  ` : `
    <path fill="#473949" d="M113 81l-10-41 76-3 11 42z"/>
    <path fill="#f5d498" d="M119 73l-8-28 64-2 8 29z"/>
    <path d="M124 53h24m-22 7h37m-9-7h12" stroke="#a36957" fill="none"/>
    <path d="M108 81h105l-13 6h-89zM221 65h21l-3 20h-16z"/>
    <path d="M240 64q16-2 10 9l-8 4" fill="none" stroke-width="3.5"/>
    <path d="M267 78l2-22q-30 0-23-23 18 2 23 17-3-23 10-34 8 12-4 36 6-18 23-16-3 25-24 21v22"/>
    <path d="M253 63h34l-5 23h-24z" fill="#bc6348"/>`;
  return `<svg class="office-strip window-${mood}" viewBox="0 0 300 106" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <path fill="var(--light)" d="M0 0h300v106H0z"/>
    <circle cx="92" cy="31" r="21" fill="#ffe5a6"/>
    <path fill="#f9d8aa" d="M65 44l115-5-32 5H65m92-17 85-4-10 4z"/>
    <path fill="var(--far)" d="M0 25h28v17h29V29h23v28h18V44h33V21h18V10h4v11h8v30h46V16h31v17h24V7h28v33h10v66H0z"/>
    <path fill="var(--near)" d="M0 62h28V15h18v53h21V54h22v20h19V49h16v31h77V54h26V30h19v27h20V38h24V16h15v90H0z"/>
    <path stroke="#ffcb81" stroke-width="3" stroke-dasharray="6 4" d="M30 22h16m-16 8h16m-16 8h14m25 22h19m141-24h17m-17 7h17m-17 7h14m27-5h17m-17 6h17M137 31h19"/>
    <g stroke="#1e2431" fill="#242634" stroke-linejoin="round" stroke-width="2.5">
      <path d="M0 87h300v19H0zM54 0h4v87h-4zm142 0h4v88h-4zM0 8l300-6v3L0 11zM85 8v16"/>
      ${view}
    </g>
  </svg>`;
};
