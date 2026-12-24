---
marp: true
theme: default
lang: en
size: 16:9
title: Where did the tanks go? | Sentinel Lens
description: Interactive Sentinel-2 super-resolution comparisons from Kochi, APERTURE SiFC sites and SentinelKilnDB locations.
style: |
  @font-face {font-family:Geist;src:url("./geist.woff2") format("woff2");font-weight:100 900}
  @font-face {font-family:GM;src:url("./geist-mono.woff2") format("woff2");font-weight:100 900}
  section{--lime:#cefa85;--fg:#f4f7f5;--muted:#b7c2bd;--rule:#3b4543;--mono:GM,"Courier New",monospace;background:#111716;color:var(--fg);width:1280px;height:720px;display:block;padding:0;font:400 22px/1.32 Geist,Arial,sans-serif;letter-spacing:-.3px}
  section *{box-sizing:border-box}
  section .inside{position:absolute;inset:0;padding:35px 52px;overflow:hidden}
  section .top,section .foot,section .tag,section .key,section .flag{display:flex;align-items:center;justify-content:space-between}
  section .top{font:500 15px/1.2 var(--mono);color:var(--muted);letter-spacing:.8px;white-space:pre;display:grid;grid-template-columns:1fr auto 1fr}
  section .top div:last-child{text-align:right}
  section .flag{justify-content:flex-start;gap:12px;color:var(--lime);letter-spacing:1.6px}
  section .flag em{width:17px;height:17px;display:block;border:4px solid var(--lime);border-radius:50%;box-shadow:6px 0 0 -3px #111716,8px 0 0 -3px var(--lime);margin-right:4px}
  section h1{padding:0;margin:25px 0 9px;color:var(--fg);font-size:47px;line-height:1.11;font-weight:585;letter-spacing:-1.83px;border:none}
  section .sub{font-size:22.5px;line-height:1.28;color:#c9d3cf;letter-spacing:-.34px}
  section .content{position:absolute;left:52px;right:52px;top:202px}
  section .three,section .atlas,section .catalog,section .split,section .steps{display:grid;gap:18px;grid-template-columns:repeat(3,minmax(0,1fr))}
  section a,section a:visited{color:var(--lime);text-decoration:none}
  section a:hover{text-decoration:underline}
  section img{display:block;width:100%;margin:0;background:transparent;max-width:none;max-height:none}
  section .tag{margin:0 0 10px;font-size:21px;line-height:1.15;font-weight:550;color:var(--fg)}
  section small,section .micro{font:450 15px/1.3 var(--mono);color:var(--muted);letter-spacing:-.15px}
  section .panel{min-width:0;display:block}
  section a.panel:hover img,section a.tile:hover img{outline:3px solid var(--lime)}
  section .note{margin-top:22px;font-size:22.5px;line-height:1.34;color:#d5dfda;letter-spacing:-.26px;max-width:1160px}
  section b{font-weight:590;color:var(--fg)}
  section .note b,.hi{color:var(--lime)!important}
  section .lo{color:#ff9c80}
  section .foot{position:absolute;bottom:20px;left:52px;right:52px;padding-top:14px;border-top:1px solid var(--rule);font:450 15px/1.25 Geist,Arial,sans-serif;letter-spacing:0;color:#acbbb5}
  section .foot a{color:#d1dbd7}
  section a.button{display:inline-block;font-size:16px;line-height:22px;color:var(--lime);font-weight:560;white-space:nowrap}
  section .cover h1{font-size:73px;letter-spacing:-3.25px;line-height:1.08;margin-top:34px}
  section .cover .content{top:251px}
  section .cover .note{margin-top:26px;font-size:24px}
  section .key{justify-content:flex-start;gap:36px;font-size:17px;margin:15px 0;color:#fff}
  section .tanks .note{margin-top:18px;font-size:24px}
  section .tanks .tag small{font-size:18px;color:var(--lime)}
  section .micro{margin-top:24px}
  section .tanks .micro,section .numbers .micro{font-size:15.5px}
  section .split{grid-template-columns:1.88fr 1fr;gap:40px}
  section .mxrow,section .line{display:grid;align-items:center;border-bottom:1px solid var(--rule);text-align:right;grid-template-columns:185px 1fr 57px 84px;font:450 20px var(--mono);min-height:49px;color:#c6d0ca}
  section .mxrow span:first-child,section .line span:first-child{text-align:left;font:500 20px Geist,Arial,sans-serif;color:var(--fg)}
  section .ticks{display:grid;grid-template-columns:repeat(16,1fr);gap:4px}
  section .ticks i{height:22px;background:#36413f}
  section .ticks i.yes{background:var(--lime)}
  section .ticks i:is(:nth-child(4),:nth-child(7),:nth-child(10),:nth-child(13)){margin-left:5px}
  section .mxrow strong{color:var(--fg);font-weight:600}
  section .mxhead,section .mxhead span:first-child{font:500 16px var(--mono);min-height:39px}
  section .mxhead .ticks b{text-align:center;color:var(--muted)}
  section .side{font-size:22px;color:#cdd7d2;padding:16px 0 0 25px;border-left:1px solid var(--rule)}
  section h2{color:var(--fg);font-size:27px;letter-spacing:-.75px;font-weight:570;line-height:1.15;margin:0 0 13px;padding:0;border:0}
  section .chart .note{margin-top:30px}
  section .atlas{grid-template-columns:repeat(3,1fr);gap:12px 18px}
  section .tile img{height:137px;object-fit:cover}
  section .tile .tag{font-size:18px;margin:7px 0 0}
  section .tile small{color:var(--lime)}
  section .intro .content{top:192px}
  section .intro .note{margin-top:17px}
  section .duo{display:grid;align-items:center;grid-template-columns:226px repeat(3,1fr);gap:14px;margin-bottom:10px}
  section .duo img{height:159px;object-fit:cover}
  section .duo.head{font:540 19px Geist,Arial,sans-serif;margin-bottom:8px}
  section .pairname{display:block;font-size:22px;font-weight:550}
  section .pairname small{display:block;font-size:16px;margin-top:5px}
  section .paired .content{top:187px}
  section .paired .note{margin-top:17px;font-size:21.5px}
  section .line{min-height:61px;font-size:25px;letter-spacing:-.5px}
  section .line span:first-child{font-size:23px}
  section .line.head,section .line.head span:first-child{font:500 18px Geist,Arial,sans-serif;color:#aab9b3;min-height:47px}
  section .line:last-child{background:#1e2825}
  section .line span{padding:0 18px}
  section .numbers .note{margin-top:28px;font-size:23px}
  section .numbers .micro{font:400 17.5px Geist,Arial,sans-serif;margin-top:16px}
  section .steps{grid-template-columns:1fr 1fr;gap:23px 45px}
  section .steps>div{border-top:1px solid var(--rule);padding-top:16px;font-size:20.5px;color:#c7d2cd;min-height:153px}
  section .steps small{float:left;color:var(--lime);font-size:19px;margin:4px 17px 0 0}
  section .steps h2{font-size:25px;margin-bottom:11px}
  section .steps .inline{margin-top:14px;font-size:17px}
  section .guide>div{min-height:182px;font-size:21px}
  section .catalog{grid-template-columns:repeat(7,1fr);gap:21px 12px}
  section .catalog img{height:137px}
  section .catalog .tag{font-size:17px}
  section .finish .note{margin-top:22px}
  section a.tile{display:block;width:100%;min-width:0}
  section .atlas .tile img{width:100%;height:137px;object-fit:cover}
  section .intro .tag{font-size:19px}
  section .atlas a.tile,section .atlas a.tile img{width:380px!important;min-width:380px!important}
---

<div class="inside cover">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>WILLINGDON ISLAND   /   KOCHI, INDIA</div><div>01 / 20</div></div>
<h1>Where did the tanks go?</h1>
<div class="sub">A closer look at what Sentinel-2 super-resolution preserves in tanks, kilns and industrial sites.</div>
<div class="content"><div class="three"><div class="panel"><div class="tag"><span>Sentinel-2</span><small>3 FEB 2018</small></div><img alt="Sentinel-2 3 FEB 2018" src="images/tank-source-stack.png"></div><div class="panel"><div class="tag"><span>Satlas · 8 dates</span><small>4× MODEL</small></div><img alt="Satlas · 8 dates 4× MODEL" src="images/tank-satlas8-stack.png"></div><div class="panel"><div class="tag"><span>DigitalGlobe</span><small>1 FEB 2018</small></div><img alt="DigitalGlobe 1 FEB 2018" src="images/tank-reference-stack.png"></div></div><div class="note"><b>Follow the white roofs.</b> Eight satellite passes produce long bright strips where an independent image shows rows of individual tanks.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=tanks">Run the Kochi study &nbsp;↗</a></div>
</div>

---

<div class="inside tanks">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>KOCHI   /   THE SAME 16 GAPS</div><div>02 / 20</div></div>
<h1>Three gaps each. None in common.</h1>
<div class="sub">We marked 21 tank centres in five rows on the reference image, then tested each neighbouring pair.</div>
<div class="content"><div class="three"><div class="panel"><div class="tag"><span>Independent reference</span><small>16 / 16</small></div><img alt="Independent reference 16 / 16" src="images/tank-reference-marked.png"></div><div class="panel"><div class="tag"><span>Satlas · 1 date</span><small>3 / 16</small></div><img alt="Satlas · 1 date 3 / 16" src="images/tank-satlas1-marked.png"></div><div class="panel"><div class="tag"><span>Satlas · 8 dates</span><small>3 / 16</small></div><img alt="Satlas · 8 dates 3 / 16" src="images/tank-satlas8-marked.png"></div></div><div class="key"><span>● &nbsp; Roof centre</span><span class="hi">● &nbsp; Brightness dip ≥ 10%</span><span class="lo">⊖ &nbsp; Below cutoff</span></div><div class="note"><b>The marks stay fixed.</b> A green dot means the space between roofs is darker than both centres by at least 25.5 grey levels out of 255. Shadows can also pass this test.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=tanks">Inspect each pair &nbsp;↗</a></div>
</div>

---

<div class="inside tanks">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>KOCHI   /   MULTI-DATE MODELS</div><div>03 / 20</div></div>
<h1>The models disagree on the number of rows</h1>
<div class="sub">Satlas separates some rows into strips. HighResNet smooths several neighbouring rows into one bright area.</div>
<div class="content"><div class="three"><div class="panel"><div class="tag"><span>Satlas · 4 dates</span><small>2 / 16</small></div><img alt="Satlas · 4 dates 2 / 16" src="images/tank-satlas4-stack.png"></div><div class="panel"><div class="tag"><span>Satlas · 8 dates</span><small>3 / 16</small></div><img alt="Satlas · 8 dates 3 / 16" src="images/tank-satlas8-stack.png"></div><div class="panel"><div class="tag"><span>HighResNet · 8 dates</span><small>0 / 16</small></div><img alt="HighResNet · 8 dates 0 / 16" src="images/tank-highres8-stack.png"></div></div><div class="note"><b>Focus on the group at upper left.</b> All three models receive the same first four images. The two eight-date models also receive the same four additional images.</div><div class="micro">Separate models trained on US imagery &nbsp; / &nbsp; 10% cutoff for all three &nbsp; / &nbsp; All inference runs in the browser</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/allenai/satlas-super-resolution">S2-NAIP models ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=tanks">Pan the six views together &nbsp;↗</a></div>
</div>

---

<div class="inside chart">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>KOCHI   /   MEASUREMENT</div><div>04 / 20</div></div>
<h1>More passes gave no consistent gain</h1>
<div class="sub">Each square represents one gap. The letters identify the five rows of roofs. Green marks a pass at 10%.</div>
<div class="content"><div class="split"><div class="mx"><div class="mxrow mxhead"><span>Layer</span><div class="ticks"><b style="grid-column:span 3">A</b><b style="grid-column:span 3">B</b><b style="grid-column:span 3">C</b><b style="grid-column:span 3">D</b><b style="grid-column:span 4">E</b></div><span>Hits</span><span>Shift</span></div><div class="mxrow"><span>DigitalGlobe</span><div class="ticks"><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i><i class="yes"></i></div><strong>16</strong><span>14–16</span></div><div class="mxrow"><span>Sentinel-2</span><div class="ticks"><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i></div><strong>0</strong><span>0–0</span></div><div class="mxrow"><span>Satlas · 1 date</span><div class="ticks"><i class=""></i><i class="yes"></i><i class="yes"></i><i class=""></i><i class=""></i><i class="yes"></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i></div><strong>3</strong><span>2–4</span></div><div class="mxrow"><span>Satlas · 4 dates</span><div class="ticks"><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class="yes"></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class="yes"></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i></div><strong>2</strong><span>0–6</span></div><div class="mxrow"><span>Satlas · 8 dates</span><div class="ticks"><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class="yes"></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class="yes"></i><i class="yes"></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i></div><strong>3</strong><span>0–3</span></div><div class="mxrow"><span>HighResNet · 8</span><div class="ticks"><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i><i class=""></i></div><strong>0</strong><span>0–0</span></div></div><div class="side"><h2>How stable is it?</h2>Moving the marks by one output pixel in either direction changes the four-date result from 2 to anywhere between 0 and 6.<br><br>At a 5% cutoff, the one-date model passes 8 gaps and the eight-date model passes 5.</div></div><div class="note"><b>One site, 16 related pairs.</b> These counts measure contrast at known positions. Counting tanks would also require detecting missing and invented roofs.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Scoring method ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/allenai/satlas-super-resolution">Allen AI models ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/kochistudy/sources.json">Source dates ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=tanks">Export results in the app &nbsp;↗</a></div>
</div>

---

<div class="inside tanks">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>KOCHI   /   INPUT ORDER</div><div>05 / 20</div></div>
<h1>Reversing the dates changes the prediction</h1>
<div class="sub">We kept the eight-input Satlas network fixed. Only the images in its eight input slots changed.</div>
<div class="content"><div class="three"><div class="panel"><div class="tag"><span>3 Feb repeated ×8</span><small>1 / 16</small></div><img alt="3 Feb repeated ×8 1 / 16" src="images/tank-satlas8-repeat.png"></div><div class="panel"><div class="tag"><span>Eight distinct dates</span><small>3 / 16</small></div><img alt="Eight distinct dates 3 / 16" src="images/tank-satlas8-stack.png"></div><div class="panel"><div class="tag"><span>Same dates, reversed</span><small>1 / 16</small></div><img alt="Same dates, reversed 1 / 16" src="images/tank-satlas8-reverse.png"></div></div><div class="note"><b>The reversed stack retains only gap D2.</b> Repeating one date retains A3. Testing more permutations would show how much of the difference comes from ordering.</div><div class="micro">28 Dec 2017 – 26 Feb 2018 &nbsp; / &nbsp; Level-1C true colour &nbsp; / &nbsp; 4× output at roughly 2.35 m spacing &nbsp; / &nbsp; 10% cutoff</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://arxiv.org/abs/2311.18082">Satlas paper ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/allenai/satlas-super-resolution">Model weights ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=tanks">Switch the inputs &nbsp;↗</a></div>
</div>

---

<div class="inside intro">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>APERTURE   /   SIX FACILITY CLASSES</div><div>06 / 20</div></div>
<h1>Which parts let us recognise a facility?</h1>
<div class="sub">In APERTURE, Rishabh Mondal, Nipun Batra and Utkarsh Mall tested this by removing parts from images.</div>
<div class="content"><div class="atlas"><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48"><img alt="LNG terminal" src="images/sifc48-opensr.png"><div class="tag"><span>LNG terminal</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc303"><img alt="Oil refinery" src="images/sifc303-opensr.png"><div class="tag"><span>Oil refinery</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc188"><img alt="Wastewater" src="images/sifc188-opensr.png"><div class="tag"><span>Wastewater</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc251"><img alt="Nuclear power" src="images/sifc251-opensr.png"><div class="tag"><span>Nuclear power</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc87"><img alt="Power plant" src="images/sifc87-opensr.png"><div class="tag"><span>Power plant</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0"><img alt="Iron and steel" src="images/sifc0-opensr.png"><div class="tag"><span>Iron and steel</span><small>↗</small></div></a></div><div class="note"><b>Here we ask which parts survive reconstruction.</b> These OpenSR views use new Sentinel-2 acquisitions at six of the 800 SiFC sites. Select a site to compare models.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://arxiv.org/abs/2609.38603">Read APERTURE &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>KOCHI, INDIA   /   LNG   /   19 FEB 2026</div><div>07 / 20</div></div>
<h1>Two large tanks stay separate</h1>
<div class="sub">At a second Kochi site, the gap between the two bright roofs is already visible in the 10 m input.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48"><div class="tag"><span>Sentinel-2</span><small>10 M INPUT</small></div><img alt="Sentinel-2 10 M INPUT" src="images/sifc48-original.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48"><div class="tag"><span>OpenSR GAN</span><small>RGB + NIR</small></div><img alt="OpenSR GAN RGB + NIR" src="images/sifc48-opensr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48"><div class="tag"><span>Real-ESRGAN x4+</span><small>RGB</small></div><img alt="Real-ESRGAN x4+ RGB" src="images/sifc48-plus.png"></a></div><div class="note"><b>Look at the shadows on the left.</b> Both predictions keep two distinct objects. This site differs from Willingdon Island in spacing, roof size and acquisition year.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48">Compare all six models &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>UNITED STATES   /   OIL REFINERY   /   22 MAR 2026</div><div>08 / 20</div></div>
<h1>Where does one tank end?</h1>
<div class="sub">Follow the bright diagonal row just left of centre. Some neighbouring roofs touch in the RGB prediction.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc303"><div class="tag"><span>Sentinel-2</span><small>10 M INPUT</small></div><img alt="Sentinel-2 10 M INPUT" src="images/sifc303-original.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc303"><div class="tag"><span>OpenSR GAN</span><small>RGB + NIR</small></div><img alt="OpenSR GAN RGB + NIR" src="images/sifc303-opensr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc303"><div class="tag"><span>Real-ESRGAN x4+</span><small>RGB</small></div><img alt="Real-ESRGAN x4+ RGB" src="images/sifc303-plus.png"></a></div><div class="note"><b>Try counting before looking at the basemap.</b> The large round roof at lower right is easier to trace than the smaller roofs above it. Bright pixels can hide real boundaries.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc303">Compare all six models &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>INDIA   /   WASTEWATER   /   6 MAR 2026</div><div>09 / 20</div></div>
<h1>Four dark circles give a useful control</h1>
<div class="sub">The central two-by-two arrangement is visible even when the outer edges are hard to trace.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc188"><div class="tag"><span>Sentinel-2</span><small>10 M INPUT</small></div><img alt="Sentinel-2 10 M INPUT" src="images/sifc188-original.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc188"><div class="tag"><span>SEN2SR Lite</span><small>RGB + NIR</small></div><img alt="SEN2SR Lite RGB + NIR" src="images/sifc188-sen2sr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc188"><div class="tag"><span>OpenSR GAN</span><small>RGB + NIR</small></div><img alt="OpenSR GAN RGB + NIR" src="images/sifc188-opensr.png"></a></div><div class="note"><b>Count and shape are different tests.</b> Four separate centres can survive while the predicted diameters and the thin paths between basins change.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc188">Compare all six models &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>APERTURE   /   WASTEWATER ACROSS THREE COUNTRIES</div><div>10 / 20</div></div>
<h1>The same facility label covers different shapes</h1>
<div class="sub">OpenSR GAN at three SiFC locations. Each panel opens its own dated patch at the displayed zoom.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc189"><div class="tag"><span>Bengaluru, India ↗</span><small>1 FEB 2026</small></div><img alt="Bengaluru, India ↗ 1 FEB 2026" src="images/sifc189-opensr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc415"><div class="tag"><span>United States ↗</span><small>3 JUN 2026</small></div><img alt="United States ↗ 3 JUN 2026" src="images/sifc415-opensr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc754"><div class="tag"><span>China ↗</span><small>11 JAN 2026</small></div><img alt="China ↗ 11 JAN 2026" src="images/sifc754-opensr.png"></a></div><div class="note"><b>Match components before comparing places.</b> The sites contain different mixes of round and rectangular structures. Scale, season and local context also differ here.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">Browse the SiFC sites &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>UNITED STATES   /   NUCLEAR POWER   /   4 MAY 2026</div><div>11 / 20</div></div>
<h1>A tower rim is easier to see than its surroundings</h1>
<div class="sub">Look below the dark oblong basin. A circular rim sits beside a bright plume and a deep shadow.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc251"><div class="tag"><span>Sentinel-2</span><small>10 M INPUT</small></div><img alt="Sentinel-2 10 M INPUT" src="images/sifc251-original.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc251"><div class="tag"><span>OpenSR GAN</span><small>RGB + NIR</small></div><img alt="OpenSR GAN RGB + NIR" src="images/sifc251-opensr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc251"><div class="tag"><span>SRNet</span><small>RGB</small></div><img alt="SRNet RGB" src="images/sifc251-srnet.png"></a></div><div class="note"><b>A useful annotation separates three cues.</b> Trace the tower, shadow and plume independently. Steam and shadows may move between acquisitions even when a tower stays fixed.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc251">Compare all six models &nbsp;↗</a></div>
</div>

---

<div class="inside paired">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>INDIA   /   POWER AND STEEL</div><div>12 / 20</div></div>
<h1>Repeating units or one continuous roof?</h1>
<div class="sub">Read across each row. The two sites use different zoom levels.</div>
<div class="content"><div class="duo head"><span></span><span>Sentinel-2</span><span>OpenSR GAN</span><span>Real-ESRGAN</span></div><div class="duo"><a class="pairname" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc87">Power plant ↗<small>15 Jan 2026</small></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc87"><img alt="Power plant Sentinel-2" src="images/sifc87-original.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc87"><img alt="Power plant OpenSR GAN" src="images/sifc87-opensr.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc87"><img alt="Power plant Real-ESRGAN" src="images/sifc87-rgb.png"></a></div><div class="duo"><a class="pairname" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0">Iron and steel ↗<small>15 Feb 2026</small></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0"><img alt="Iron and steel Sentinel-2" src="images/sifc0-original.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0"><img alt="Iron and steel OpenSR GAN" src="images/sifc0-opensr.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0"><img alt="Iron and steel Real-ESRGAN" src="images/sifc0-rgb.png"></a></div><div class="note"><b>Trace the gaps.</b> The row of small blue roofs stays segmented. The long diagonal buildings below acquire different internal edges in the two predictions.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">APERTURE · SiFC ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0">Open the steel site &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>BIHAR, INDIA   /   BRICK KILNS   /   29 FEB 2024</div><div>13 / 20</div></div>
<h1>The yards stand out along the river</h1>
<div class="sub">The orange rectangles sit close to the bank. Compare the speckled strips around the central yard.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln0"><div class="tag"><span>Sentinel-2</span><small>10 M INPUT</small></div><img alt="Sentinel-2 10 M INPUT" src="images/kiln0-original.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln0"><div class="tag"><span>OpenSR GAN</span><small>RGB + NIR</small></div><img alt="OpenSR GAN RGB + NIR" src="images/kiln0-opensr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln0"><div class="tag"><span>Real-ESRGAN x4+</span><small>RGB</small></div><img alt="Real-ESRGAN x4+ RGB" src="images/kiln0-plus.png"></a></div><div class="note"><b>Can we infer kiln technology from this view?</b> The full SentinelKilnDB chip has 13 Zigzag boxes and one FCBK box. Those labels apply to the original chip. This is a separate pass.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln0">Compare all six models &nbsp;↗</a></div>
</div>

---

<div class="inside single">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>WEST BENGAL, INDIA   /   BRICK KILNS   /   4 JAN 2024</div><div>14 / 20</div></div>
<h1>One riverbank, two versions of the same yard</h1>
<div class="sub">Follow the vertical line of orange sites beside the river. The lower two are especially revealing.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln1"><div class="tag"><span>Sentinel-2</span><small>10 M INPUT</small></div><img alt="Sentinel-2 10 M INPUT" src="images/kiln1-original.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln1"><div class="tag"><span>SEN2SR Lite</span><small>RGB + NIR</small></div><img alt="SEN2SR Lite RGB + NIR" src="images/kiln1-sen2sr.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln1"><div class="tag"><span>OpenSR GAN</span><small>RGB + NIR</small></div><img alt="OpenSR GAN RGB + NIR" src="images/kiln1-opensr.png"></a></div><div class="note"><b>OpenSR adds fine lines across the fields.</b> SEN2SR Lite leaves smoother interiors. Verifying a chimney or trench requires a dated, higher-resolution view.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln1">Compare all six models &nbsp;↗</a></div>
</div>

---

<div class="inside paired">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>SOUTH ASIA   /   BRICK KILNS</div><div>15 / 20</div></div>
<h1>The background changes the task</h1>
<div class="sub">An orange yard among fields has different neighbours from a yard surrounded by dark water.</div>
<div class="content"><div class="duo head"><span></span><span>Sentinel-2</span><span>OpenSR GAN</span><span>Real-ESRGAN x4+</span></div><div class="duo"><a class="pairname" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln2">Uttar Pradesh ↗<small>5 Dec 2023</small></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln2"><img alt="Uttar Pradesh Sentinel-2" src="images/kiln2-original.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln2"><img alt="Uttar Pradesh OpenSR GAN" src="images/kiln2-opensr.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln2"><img alt="Uttar Pradesh Real-ESRGAN x4+" src="images/kiln2-plus.png"></a></div><div class="duo"><a class="pairname" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln3">Bangladesh ↗<small>17 Dec 2023</small></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln3"><img alt="Bangladesh Sentinel-2" src="images/kiln3-original.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln3"><img alt="Bangladesh OpenSR GAN" src="images/kiln3-opensr.png"></a><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln3"><img alt="Bangladesh Real-ESRGAN x4+" src="images/kiln3-plus.png"></a></div><div class="note"><b>Test nearby lookalikes too.</b> APERTURE studied 100 kiln conversions separately. These four kiln views use SentinelKilnDB validation locations and different acquisitions.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://arxiv.org/abs/2609.38603">Read the conversion study &nbsp;↗</a></div>
</div>

---

<div class="inside numbers">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>PUBLISHED RESULTS   /   SENTINELKILNDB, TABLE 5</div><div>16 / 20</div></div>
<h1>The model ranking flips by kiln type</h1>
<div class="sub">Published YOLOv11L-OBB detection scores at 0.50 overlap. The last column compares two methods in AP points.</div>
<div class="content"><div class="values ap"><div class="line head" style="grid-template-columns:1.85fr .85fr .7fr .85fr 1fr 1.5fr"><span>Kiln type</span><span>Bilinear</span><span>HiT</span><span>SwinIR</span><span>ESRGAN</span><span>ESRGAN − SwinIR</span></div><div class="line " style="grid-template-columns:1.85fr .85fr .7fr .85fr 1fr 1.5fr"><span>Circular FCBK</span><span>22.77</span><span>53.79</span><span>37.01</span><span>47.43</span><span><b class="hi">+10.42</b></span></div><div class="line " style="grid-template-columns:1.85fr .85fr .7fr .85fr 1fr 1.5fr"><span>FCBK</span><span>34.00</span><span>53.88</span><span>48.11</span><span>42.89</span><span><b class="lo">−5.22</b></span></div><div class="line " style="grid-template-columns:1.85fr .85fr .7fr .85fr 1fr 1.5fr"><span>Zigzag</span><span>86.11</span><span>88.28</span><span>86.54</span><span>87.35</span><span>+0.81</span></div><div class="line " style="grid-template-columns:1.85fr .85fr .7fr .85fr 1fr 1.5fr"><span>Class-agnostic mAP50</span><span>87.64</span><span>90.74</span><span>89.52</span><span>90.12</span><span>+0.60</span></div></div><div class="micro">FCBK = fixed chimney Bull’s trench kiln &nbsp; / &nbsp; Class rows show AP50 &nbsp; / &nbsp; All methods use 512 × 512 outputs</div><div class="note"><b>A pooled score hides the reversal.</b> HiT leads all three class rows here. These are published detector runs. The app’s Real-ESRGAN is a different model.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://proceedings.neurips.cc/paper_files/paper/2025/file/9ab8bb568825d49ce31aa87b7e2f4ad7-Paper-Datasets_and_Benchmarks_Track.pdf#page=10">Mondal et al. · NeurIPS 2025 ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">Dataset ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://proceedings.neurips.cc/paper_files/paper/2025/file/9ab8bb568825d49ce31aa87b7e2f4ad7-Paper-Datasets_and_Benchmarks_Track.pdf#page=10">See the original table &nbsp;↗</a></div>
</div>

---

<div class="inside numbers">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>VALIDATION LABELS   /   SAMPLING</div><div>17 / 20</div></div>
<h1>The eastern sample has only 23 circular kiln labels</h1>
<div class="sub">We counted annotations by chip-centre longitude across 23,952 SentinelKilnDB validation images.</div>
<div class="content"><div class="values geo"><div class="line head" style="grid-template-columns:1.35fr 1fr 1fr 1.07fr 1.38fr"><span>Kiln type</span><span>West of 80°E</span><span>80° to <88°E</span><span>88°E and east</span><span>Median box · pixels</span></div><div class="line " style="grid-template-columns:1.35fr 1fr 1fr 1.07fr 1.38fr"><span>Circular FCBK</span><span>335</span><span>291</span><span><b class="lo">23</b></span><span>7.18 × 8.06</span></div><div class="line " style="grid-template-columns:1.35fr 1fr 1fr 1.07fr 1.38fr"><span>FCBK</span><span>6,186</span><span>4,119</span><span>1,034</span><span>4.82 × 10.33</span></div><div class="line " style="grid-template-columns:1.35fr 1fr 1fr 1.07fr 1.38fr"><span>Zigzag</span><span>3,120</span><span>3,273</span><span>2,661</span><span>4.80 × 9.60</span></div><div class="line " style="grid-template-columns:1.35fr 1fr 1fr 1.07fr 1.38fr"><span>All boxes</span><span>9,641</span><span>7,683</span><span>3,718</span><span>21,042 total</span></div></div><div class="micro">Bands cross national borders. Overlapping chips can repeat a site. Dimensions are median short and long edges in native pixels.</div><div class="note"><b>This limits an east–west comparison.</b> Match the same technology, size and setting across regions. Verify unique sites before deciding where more labels are needed.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">Validation labels ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/pipeline/kiln_support.py">Counting script ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Review the sampling plan &nbsp;↗</a></div>
</div>

---

<div class="inside design">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>PROPOSED STUDY   /   LOW-LABEL SETTINGS</div><div>18 / 20</div></div>
<h1>Does super-resolution help the hardest objects?</h1>
<div class="sub">Test whether the change in detection recall varies by object type and region after matching the imagery.</div>
<div class="content"><div class="steps"><div><small>01</small><h2>Label the reference first</h2><div>Two reviewers mark centres, outlines, types and empty areas on independent, dated imagery. Record misalignment and changes.</div></div><div><small>02</small><h2>Compare like with like</h2><div>Match class, width, spacing, season and land use. Hold out entire regions. Compare countries by income only with multiple countries per group.</div></div><div><small>03</small><h2>Vary the label budget</h2><div>Train on 1%, 5%, 10%, 25% and 100% of sites. Use the same five seeds and the same test sites for each method.</div></div><div><small>04</small><h2>Measure the cost of sharper edges</h2><div>Compare recall with bicubic at a fixed false-alarm budget. Count merges, splits and invented objects. Bootstrap geographic blocks.</div></div></div><div class="note"><b>A first comparison within India</b> would pair similar kiln sites across regions and test whether the ranking still changes after matching for type and size.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Study design ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups">Country classifications ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Read the protocol &nbsp;↗</a></div>
</div>

---

<div class="inside design">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>FIELD GUIDE   /   SOURCES AND CONTROLS</div><div>19 / 20</div></div>
<h1>How to read a comparison</h1>
<div class="sub">Every image in this presentation is a capture from Sentinel Lens. Links open the app or the underlying source.</div>
<div class="content"><div class="steps guide"><div><h2>Kochi experiment</h2><div>Eight Level-1C passes feed Satlas and HighResNet models trained on US imagery. The 1 Feb 2018 DigitalGlobe crop is reserved for evaluation.</div><div class="inline"><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/kochistudy/sources.json">Stack ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/allenai/satlas-super-resolution">Models ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">Reference ↗</a></div></div><div><h2>Single-date comparisons</h2><div>The input is Level-2A. OpenSR GAN and SEN2SR Lite use RGB and near-infrared. The general models use display RGB. All predict a 4× grid.</div><div class="inline"><a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/#models">Model details ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?map=1">Map ↗</a></div></div><div><h2>Data and credits</h2><div>Modified Copernicus Sentinel data, 2017–2026. Cropped and reprojected © DigitalGlobe / OIN. The kiln material is for noncommercial use.</div><div class="inline"><a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">Kiln terms ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/public/scenes/APERTURE-LICENSE.txt">SiFC licence ↗</a></div></div><div><h2>Reopen any view</h2><div>The app loads an archived patch. Drag or zoom any panel. Check the date before using a reference. World Imagery can be older or newer.</div><div class="inline"><a class="" target="_blank" rel="noopener" href="https://arxiv.org/abs/2609.38603">APERTURE ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/src/cases.json">Scene IDs ↗</a></div></div></div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/">Code and attribution ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Scoring and limitations ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/">Open Sentinel Lens &nbsp;↗</a></div>
</div>

---

<div class="inside finish">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>INTERACTIVE INDEX   /   14 PATCHES</div><div>20 / 20</div></div>
<h1>Pick a site and inspect the evidence</h1>
<div class="sub">Choose any OpenSR thumbnail to compare the same acquisition across all six models in a linked grid.</div>
<div class="content"><div class="catalog"><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln0"><img alt="Bihar" src="images/kiln0-opensr.png"><div class="tag"><span>Bihar</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln1"><img alt="West Bengal" src="images/kiln1-opensr.png"><div class="tag"><span>West Bengal</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln2"><img alt="Uttar Pradesh" src="images/kiln2-opensr.png"><div class="tag"><span>Uttar Pradesh</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln3"><img alt="Bangladesh" src="images/kiln3-opensr.png"><div class="tag"><span>Bangladesh</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48"><img alt="Kochi LNG" src="images/sifc48-opensr.png"><div class="tag"><span>Kochi LNG</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc238"><img alt="US LNG" src="images/sifc238-opensr.png"><div class="tag"><span>US LNG</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc303"><img alt="US refinery" src="images/sifc303-opensr.png"><div class="tag"><span>US refinery</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc188"><img alt="Basins · India" src="images/sifc188-opensr.png"><div class="tag"><span>Basins · India</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc189"><img alt="Bengaluru" src="images/sifc189-opensr.png"><div class="tag"><span>Bengaluru</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc415"><img alt="Basins · US" src="images/sifc415-opensr.png"><div class="tag"><span>Basins · US</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc754"><img alt="Basins · China" src="images/sifc754-opensr.png"><div class="tag"><span>Basins · China</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc87"><img alt="Power · India" src="images/sifc87-opensr.png"><div class="tag"><span>Power · India</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc251"><img alt="Nuclear · US" src="images/sifc251-opensr.png"><div class="tag"><span>Nuclear · US</span><small>↗</small></div></a><a class="tile" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc0"><img alt="Steel · India" src="images/sifc0-opensr.png"><div class="tag"><span>Steel · India</span><small>↗</small></div></a></div><div class="note"><b>Start with a count.</b> Mark what you see in Sentinel-2, then inspect one prediction at a time. Which boundaries would you trust enough to label?</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">SiFC ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=tanks">Return to the tank study &nbsp;↗</a></div>
</div>
