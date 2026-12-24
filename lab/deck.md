---
marp: true
theme: default
lang: en
size: 16:9
title: Does a sharper image help a detector? | Sentinel Lens
description: A paired vision-language model experiment on tank roofs and brick kilns.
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

  section .pics .content{top:193px}
  section .pics .three{margin:0 49px;gap:28px}
  section .pics .tag{font-size:21px}
  section .pics .tag small{font-size:15px;color:var(--lime)}
  section .pics .panel img{height:337px;object-fit:cover}
  section .pics .note{margin-top:19px;font-size:22px}
  section .counts{display:grid;grid-template-columns:repeat(4,1fr);margin-top:28px}
  section .counts strong{font:500 108px/1.3 var(--mono);letter-spacing:-7px}
  section .switchbar{display:grid;grid-template-columns:repeat(32,1fr);gap:5px;height:58px;margin:22px 0 38px}
  section .churn .note{font-size:24px}
  section .fullscores .content{top:187px}
  section .fullscores .line,section .fullscores .line.head{min-height:39px;font-size:20px}
  section .fullscores .line span:first-child{font-size:20px}
  section .fullscores .line.head span,section .fullscores .line.head{font-size:17px}
  section .fullscores .line:last-child{background:transparent}
  section .fullscores .note{margin-top:23px;font-size:21px}
  section .kilnpr .line,section .kilnpr .line.head{min-height:50px}
---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>LAB EXERCISE   /   KOCHI, INDIA</div><div>01 / 17</div></div>
<h1>Does a sharper image help a detector?</h1>
<div class="sub">Point to every white, circular storage tank roof. How many would you mark in each view?</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect"><div class="tag"><span>Sentinel-2</span><small>10 M · 3 FEB 2018</small></div><img alt="Sentinel-2 10 M · 3 FEB 2018" src="images/first0.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect"><div class="tag"><span>Independent image</span><small>1 M · 1 FEB 2018</small></div><img alt="Independent image 1 M · 1 FEB 2018" src="images/first1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect"><div class="tag"><span>OpenSR GAN</span><small>4× · 3 FEB 2018</small></div><img alt="OpenSR GAN 4× · 3 FEB 2018" src="images/first2.png"></a></div><div class="note"><b>Make a prediction before moving on.</b> Will the model find more real roofs after super-resolution? Will it also mark more objects that are absent?</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/lab/watch.html">Watch the one-minute demo &nbsp;↗</a></div>
</div>

---

<div class="inside design">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>PROTOCOL   /   SAME PATCH, ONE INPUT AT A TIME</div><div>02 / 17</div></div>
<h1>Hold the question fixed. Change the image.</h1>
<div class="sub">The model gets a single unmarked 640 × 640 image per request. It never sees another condition in that chat.</div>
<div class="content"><div class="steps"><div><small>01</small><h2>Build matched views</h2><div>Use one 200 m square. Enlarge native Sentinel pixels, run bicubic and six single-image SR methods, then test the independent image separately.</div></div><div><small>02</small><h2>Ask for points</h2><div>Qwen3.5-4B returns centre coordinates on a 0–1000 scale. We also ran Gemini 3.8 Flash on a subset. Neither gets the count.</div></div><div><small>03</small><h2>Match each target once</h2><div>Find the largest one-to-one set of matches within 8 m of marked centres. A second prediction on the same roof counts as extra.</div></div><div><small>04</small><h2>Check the controls</h2><div>Try 5 m and 10 m. Test a nearby warehouse with no white tanks. Keep malformed answers separate from empty lists.</div></div></div><div class="note"><b>Why equal display sizes?</b> A larger image alone can change what a vision model sees. All conditions use the same canvas and framing.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/Qwen/Qwen3.5-4B">Qwen3.5-4B ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/pilot/kochi.json">Input manifest ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/DETECTION.md">Read the full protocol &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>TANKS   /   QWEN3.5-4B   /   8 M RADIUS</div><div>03 / 17</div></div>
<h1>Four matches came with six false alarms</h1>
<div class="sub">White rings mark 23 provisional centres. A green dot is a match. A coral cross is an extra prediction.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=dense&amp;reader=qwen"><div class="tag"><span>Sentinel-2</span><small>1 HIT · 0 EXTRA</small></div><img alt="Sentinel-2 1 HIT · 0 EXTRA" src="images/dense0.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=dense&amp;reader=qwen"><div class="tag"><span>DigitalGlobe</span><small>23 HITS · 1 EXTRA</small></div><img alt="DigitalGlobe 23 HITS · 1 EXTRA" src="images/dense1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=dense&amp;reader=qwen"><div class="tag"><span>OpenSR GAN</span><small>4 HITS · 6 EXTRA</small></div><img alt="OpenSR GAN 4 HITS · 6 EXTRA" src="images/dense2.png"></a></div><div class="note"><b>Look at the diagonal line in the top right.</b> OpenSR helped Qwen locate four larger roofs. Several other predictions extend into the trees.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect">Inspect the points &nbsp;↗</a></div>
</div>

---

<div class="inside numbers">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>TANKS   /   SIZE AND SPACING</div><div>04 / 17</div></div>
<h1>On OpenSR, all five matches were larger roofs</h1>
<div class="sub">Results for the two positive Kochi crops. Each cell counts reference centres matched by Qwen within 8 m.</div>
<div class="content"><div class="values "><div class="line head" style="grid-template-columns:1.5fr .95fr .8fr .93fr .8fr 1.15fr"><span>Approx. diameter</span><span>Sentinel-2</span><span>Bicubic</span><span>OpenSR</span><span>x4+</span><span>DigitalGlobe</span></div><div class="line " style="grid-template-columns:1.5fr .95fr .8fr .93fr .8fr 1.15fr"><span>Under 15 m</span><span>1 / 21</span><span>1 / 21</span><span><b class="lo">0 / 21</b></span><span>1 / 21</span><span>19 / 21</span></div><div class="line " style="grid-template-columns:1.5fr .95fr .8fr .93fr .8fr 1.15fr"><span>15 m or more</span><span>2 / 9</span><span>1 / 9</span><span><b class="hi">5 / 9</b></span><span>1 / 9</span><span>9 / 9</span></div><div class="line " style="grid-template-columns:1.5fr .95fr .8fr .93fr .8fr 1.15fr"><span>Matched roofs</span><span>3 / 30</span><span>2 / 30</span><span>5 / 30</span><span>2 / 30</span><span>28 / 30</span></div><div class="line " style="grid-template-columns:1.5fr .95fr .8fr .93fr .8fr 1.15fr"><span>Extra predictions</span><span>0</span><span>3</span><span>6</span><span>0</span><span>1</span></div></div><div class="micro">x4+ denotes Real-ESRGAN x4+. Diameters are visual estimates from the reference. The split was exploratory.</div><div class="note"><b>Size and crowding vary together here.</b> Sample small isolated roofs and large crowded roofs before attributing the difference to size.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/pilot/kochi.json">Roof marks ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/pilot/kochi-qwen.json">Qwen responses ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=mixed&amp;reader=qwen">Inspect the mixed-size crop &nbsp;↗</a></div>
</div>

---

<div class="inside fullscores">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>TANKS   /   30 ROOFS AND ONE WAREHOUSE CONTROL</div><div>05 / 17</div></div>
<h1>OpenSR found five roofs and added seven points</h1>
<div class="sub">Qwen3.5-4B on 3 Kochi patches at 8 m. TP counts matches, FP counts extra points and FN counts misses.</div>
<div class="content"><div class="values "><div class="line head" style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Model input</span><span>TP</span><span>FP</span><span>FN</span><span>Precision</span><span>Recall</span><span>F1</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Sentinel-2</span><span>3</span><span>1</span><span>27</span><span>75.0%</span><span>10.0%</span><span>17.6%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Bicubic</span><span>2</span><span>4</span><span>28</span><span>33.3%</span><span>6.7%</span><span>11.1%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>QuickSRNet Small</span><span>3</span><span>3</span><span>27</span><span>50.0%</span><span>10.0%</span><span>16.7%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>SRNet</span><span>1</span><span>5</span><span>29</span><span>16.7%</span><span>3.3%</span><span>5.6%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Real-ESRGAN</span><span>2</span><span>1</span><span>28</span><span>66.7%</span><span>6.7%</span><span>12.1%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Real-ESRGAN x4+</span><span>2</span><span>1</span><span>28</span><span>66.7%</span><span>6.7%</span><span>12.1%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>SEN2SR Lite</span><span>1</span><span>5</span><span>29</span><span>16.7%</span><span>3.3%</span><span>5.6%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span><b class="hi">OpenSR GAN</b></span><span>5</span><span>7</span><span>25</span><span>41.7%</span><span>16.7%</span><span><b class="hi">23.8%</b></span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span><b class="hi">DigitalGlobe</b></span><span>28</span><span>2</span><span>2</span><span>93.3%</span><span>93.3%</span><span><b class="hi">93.3%</b></span></div></div><div class="note"><b>DigitalGlobe is the scored photo.</b> Esri World Imagery is available for visual comparison only.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/lab/precision-recall.csv">All scores ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/imagery/learn-to-use-ai-to-extract-information-from-world-imagery">Esri usage terms ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">DigitalGlobe ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect#scores">Compare all inputs &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>TEMPORAL SR   /   THE SAME 23 ROOFS IN KOCHI</div><div>06 / 17</div></div>
<h1>Do extra dates separate the roofs?</h1>
<div class="sub">The one-date and eight-date models each matched four roofs. The eight-date model added three more false alarms.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;method=satlas1"><div class="tag"><span>Satlas · 1 date</span><small>4 HITS · 1 EXTRA</small></div><img alt="Satlas · 1 date 4 HITS · 1 EXTRA" src="images/satlas1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;method=satlas4"><div class="tag"><span>Satlas · 4 dates</span><small>0 HITS · 1 EXTRA</small></div><img alt="Satlas · 4 dates 0 HITS · 1 EXTRA" src="images/satlas4.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;method=satlas8"><div class="tag"><span>Satlas · 8 dates</span><small>4 HITS · 4 EXTRA</small></div><img alt="Satlas · 8 dates 4 HITS · 4 EXTRA" src="images/satlas8.png"></a></div><div class="note"><b>Inspect the bright strips.</b> Which ones split into separate roofs? Compare the model points with the white circles, then try the warehouse control.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;method=satlas8">Open eight dates &nbsp;↗</a></div>
</div>

---

<div class="inside fullscores">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>TEMPORAL SR   /   30 ROOFS AND ONE WAREHOUSE CONTROL</div><div>07 / 17</div></div>
<h1>Single-date Satlas had the highest F1 here</h1>
<div class="sub">Qwen3.5-4B at 8 m on L1C imagery. Each repeated control uses eight copies of the 3 February pass.</div>
<div class="content"><div class="values "><div class="line head" style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Model input</span><span>TP</span><span>FP</span><span>FN</span><span>Precision</span><span>Recall</span><span>F1</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Sentinel-2 L1C</span><span>2</span><span>2</span><span>28</span><span>50.0%</span><span>6.7%</span><span>11.8%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Bicubic L1C</span><span>4</span><span>2</span><span>26</span><span>66.7%</span><span>13.3%</span><span>22.2%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span><b class="hi">Satlas · 1 date</b></span><span>5</span><span>3</span><span>25</span><span>62.5%</span><span>16.7%</span><span><b class="hi">26.3%</b></span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Satlas · 4 dates</span><span>1</span><span>2</span><span>29</span><span>33.3%</span><span>3.3%</span><span>6.1%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Satlas · 8 dates</span><span>4</span><span>6</span><span>26</span><span>40.0%</span><span>13.3%</span><span>20.0%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>HighResNet · 8 dates</span><span>1</span><span>4</span><span>29</span><span>20.0%</span><span>3.3%</span><span>5.7%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Satlas · 1 date × 8</span><span>0</span><span>3</span><span>30</span><span>0.0%</span><span>0.0%</span><span>0.0%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>HighResNet · 1 date × 8</span><span>2</span><span>3</span><span>28</span><span>40.0%</span><span>6.7%</span><span>11.4%</span></div></div><div class="note"><b>Separate two questions.</b> Did eight different dates help relative to repeating one? Did the multi-date model also beat the single-date model?</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/lab/precision-recall.csv">All scores ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/kochistudy/sources.json">Stack dates ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/allenai/satlas-super-resolution">Satlas ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;method=satlas8rep">Try the repeated input &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>MODEL CHECK   /   SAME HIGH-RESOLUTION INPUT</div><div>08 / 17</div></div>
<h1>The count was right. Fourteen points missed.</h1>
<div class="sub">Gemini reported exactly 23 locations. Only nine matched the provisional marks within eight metres.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect"><div class="tag"><span>Independent image</span><small>23 LABELS</small></div><img alt="Independent image 23 LABELS" src="images/first1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=dense&amp;reader=flash"><div class="tag"><span>Gemini 3.8 Flash</span><small>9 MATCHES</small></div><img alt="Gemini 3.8 Flash 9 MATCHES" src="images/denseflash1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect"><div class="tag"><span>Qwen3.5-4B</span><small>23 MATCHES</small></div><img alt="Qwen3.5-4B 23 MATCHES" src="images/dense1.png"></a></div><div class="note"><b>Change the tolerance.</b> At 5, 8 and 10 m, Gemini matched 4, 9 and 13 roofs. Qwen matched 23 at all three distances, with one extra point.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=dense&amp;reader=flash">Try the other reader &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>NEGATIVE CONTROL   /   ONE WAREHOUSE, NO TANKS</div><div>09 / 17</div></div>
<h1>A longer prompt produced 32 false alarms</h1>
<div class="sub">We added cues about white lids, shadows, rectangular roofs and scanning the scene row by row.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=empty&amp;reader=qwen"><div class="tag"><span>Independent image</span><small>0 LABELS</small></div><img alt="Independent image 0 LABELS" src="images/plain0.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=empty&amp;reader=qwen"><div class="tag"><span>Qwen · short prompt</span><small>1 EXTRA</small></div><img alt="Qwen · short prompt 1 EXTRA" src="images/empty1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=empty&amp;reader=cues"><div class="tag"><span>Qwen · added cues</span><small>32 EXTRA</small></div><img alt="Qwen · added cues 32 EXTRA" src="images/emptycues1.png"></a></div><div class="note"><b>The regular spacing is a warning.</b> The model repeats locations in a vertical line, well beyond the building. Try removing one instruction at a time.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json">© DigitalGlobe / OIN ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=empty&amp;reader=cues">See the exact prompt &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>BRICK KILNS   /   SENTINELKILNDB</div><div>10 / 17</div></div>
<h1>Which version would you give the detector?</h1>
<div class="sub">All three views come from the same 128 × 128 RGB chip in Bangladesh. Decide before revealing the scores.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen"><div class="tag"><span>Sentinel-2</span><small>NATIVE PIXELS</small></div><img alt="Sentinel-2 NATIVE PIXELS" src="images/brick0.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen"><div class="tag"><span>Bicubic</span><small>4× INTERPOLATION</small></div><img alt="Bicubic 4× INTERPOLATION" src="images/brick1.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen"><div class="tag"><span>Real-ESRGAN x4+</span><small>4× LEARNED</small></div><img alt="Real-ESRGAN x4+ 4× LEARNED" src="images/brick2.png"></a></div><div class="note"><b>The reference here is a set of kiln boxes.</b> We use their centres and a 30 m radius. There is no paired high-resolution photograph for this chip.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen">Run the comparison &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>BRICK KILNS   /   BANGLADESH</div><div>11 / 17</div></div>
<h1>In Bangladesh, Real-ESRGAN x4+ helped</h1>
<div class="sub">The detector saw one image at a time. It received the same request to locate every brick kiln.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen"><div class="tag"><span>Sentinel-2</span><small>5 HITS · 5 EXTRA</small></div><img alt="Sentinel-2 5 HITS · 5 EXTRA" src="images/yard30.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen"><div class="tag"><span>Bicubic</span><small>0 HITS · 1 EXTRA</small></div><img alt="Bicubic 0 HITS · 1 EXTRA" src="images/yard31.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen"><div class="tag"><span>Real-ESRGAN x4+</span><small>8 HITS · 0 EXTRA</small></div><img alt="Real-ESRGAN x4+ 8 HITS · 0 EXTRA" src="images/yard32.png"></a></div><div class="note"><b>Nine labelled kilns.</b> With x4+, Qwen found eight and added no extra points. The eight matches survive a tighter 20 m radius.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen">Inspect the Bangladesh site &nbsp;↗</a></div>
</div>

---

<div class="inside pics">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>BRICK KILNS   /   BIHAR, INDIA</div><div>12 / 17</div></div>
<h1>In Bihar, bicubic beat Real-ESRGAN x4+</h1>
<div class="sub">The same prompt, reader, methods and matching rule produced a different ranking.</div>
<div class="content"><div class="three"><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard0&amp;reader=qwen"><div class="tag"><span>Sentinel-2</span><small>7 HITS · 8 EXTRA</small></div><img alt="Sentinel-2 7 HITS · 8 EXTRA" src="images/yard00.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard0&amp;reader=qwen"><div class="tag"><span>Bicubic</span><small>10 HITS · 6 EXTRA</small></div><img alt="Bicubic 10 HITS · 6 EXTRA" src="images/yard01.png"></a><a class="panel" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard0&amp;reader=qwen"><div class="tag"><span>Real-ESRGAN x4+</span><small>0 HITS · 1 EXTRA</small></div><img alt="Real-ESRGAN x4+ 0 HITS · 1 EXTRA" src="images/yard02.png"></a></div><div class="note"><b>Fourteen labelled kilns.</b> The learned image prompted just one point, outside every matching radius. Which site features could explain the reversal?</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard0&amp;reader=qwen">Inspect the Bihar site &nbsp;↗</a></div>
</div>

---

<div class="inside numbers">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>PAIRED COMPARISON   /   58 LABELS, EIGHT POSITIVE CHIPS</div><div>13 / 17</div></div>
<h1>Different kiln types favour different inputs</h1>
<div class="sub">This first comparison uses three inputs. Subtypes come from the labels. Each cell counts matches at 30 m.</div>
<div class="content"><div class="values "><div class="line head" style="grid-template-columns:1.6fr .8fr .85fr .85fr .7fr 1.13fr"><span>Reference subtype</span><span>Labels</span><span>Native</span><span>Bicubic</span><span>x4+</span><span>x4+ − bicubic</span></div><div class="line " style="grid-template-columns:1.6fr .8fr .85fr .85fr .7fr 1.13fr"><span>Zigzag</span><span>32</span><span>12</span><span>14</span><span>16</span><span><b class="hi">+2</b></span></div><div class="line " style="grid-template-columns:1.6fr .8fr .85fr .85fr .7fr 1.13fr"><span>FCBK</span><span>16</span><span>0</span><span>7</span><span>4</span><span><b class="lo">−3</b></span></div><div class="line " style="grid-template-columns:1.6fr .8fr .85fr .85fr .7fr 1.13fr"><span>Circular FCBK</span><span>10</span><span>2</span><span>7</span><span>6</span><span><b class="lo">−1</b></span></div><div class="line " style="grid-template-columns:1.6fr .8fr .85fr .85fr .7fr 1.13fr"><span>All three subtypes</span><span>58</span><span>14</span><span>28</span><span>26</span><span>−2</span></div></div><div class="micro">Extra points on the same chips &nbsp; · &nbsp; Native 44 &nbsp; / &nbsp; Bicubic 17 &nbsp; / &nbsp; Real-ESRGAN x4+ 5. FCBK = fixed chimney Bull’s trench kiln.</div><div class="note"><b>Only complete positive triplets appear here.</b> One bicubic response was truncated. Three unlabelled controls stay separate. These selected examples cannot establish a population ranking.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a> &nbsp; · &nbsp; Modified Copernicus Sentinel-2 data</div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/pilot/kilns.json">Inspect all labels &nbsp;↗</a></div>
</div>

---

<div class="inside churn">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>PAIRED COMPARISON   /   THE SAME 32 ZIGZAG KILNS</div><div>14 / 17</div></div>
<h1>A net gain of two hides twenty changes</h1>
<div class="sub">Track each label through the two reconstructions. How many kilns are found in only one version?</div>
<div class="content"><div class="counts"><div><strong style="color:#f1f3f2">5</strong><h2>Both methods</h2></div><div><strong style="color:#cefa85">11</strong><h2>Only x4+</h2></div><div><strong style="color:#ff9c80">9</strong><h2>Only bicubic</h2></div><div><strong style="color:#bcc8c3">7</strong><h2>Neither</h2></div></div><div class="switchbar"><span style="background:#f1f3f2"></span><span style="background:#f1f3f2"></span><span style="background:#f1f3f2"></span><span style="background:#f1f3f2"></span><span style="background:#f1f3f2"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#cefa85"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#ff9c80"></span><span style="background:#657575"></span><span style="background:#657575"></span><span style="background:#657575"></span><span style="background:#657575"></span><span style="background:#657575"></span><span style="background:#657575"></span><span style="background:#657575"></span></div><div class="note"><b>The next question is which eleven were gained and which nine were lost.</b> Compare their size, spacing and background. Preserve the pairing when computing uncertainty.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/pilot/kilns.json">Validation boxes ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/pilot/kilns-qwen.json">Saved responses ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard2&amp;reader=qwen">Open a kiln patch &nbsp;↗</a></div>
</div>

---

<div class="inside fullscores kilnpr">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>KILN DETECTION   /   48 LABELS AND TWO CONTROLS</div><div>15 / 17</div></div>
<h1>SRNet found 34 kilns and added 14 extra points</h1>
<div class="sub">Six inputs, nine shared patches, Qwen3.5-4B at 30 m. The same seven positive chips and two controls enter every row.</div>
<div class="content"><div class="values "><div class="line head" style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Model input</span><span>TP</span><span>FP</span><span>FN</span><span>Precision</span><span>Recall</span><span>F1</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Sentinel-2</span><span>14</span><span>45</span><span>34</span><span>23.7%</span><span>29.2%</span><span>26.2%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Bicubic</span><span>23</span><span>13</span><span>25</span><span>63.9%</span><span>47.9%</span><span>54.8%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Real-ESRGAN x4+</span><span>17</span><span>6</span><span>31</span><span>73.9%</span><span>35.4%</span><span>47.9%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>Real-ESRGAN</span><span>32</span><span>14</span><span>16</span><span>69.6%</span><span>66.7%</span><span>68.1%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span>QuickSRNet Small</span><span>24</span><span>39</span><span>24</span><span>38.1%</span><span>50.0%</span><span>43.2%</span></div><div class="line " style="grid-template-columns:2.5fr .62fr .62fr .62fr 1.15fr 1fr .95fr"><span><b class="hi">SRNet</b></span><span>34</span><span>14</span><span>14</span><span>70.8%</span><span>70.8%</span><span><b class="hi">70.8%</b></span></div></div><div class="note"><b>Why did the sample shrink?</b> Two positive chips and one control had an invalid reply for at least one input. Switch to “All valid runs” in the lab to see how coverage changes each score.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">SentinelKilnDB ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/lab/coverage.csv">Run status ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/lab/precision-recall.csv">All scores ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect&amp;site=yard3&amp;reader=qwen&amp;method=srnet#scores">Compare all six inputs &nbsp;↗</a></div>
</div>

---

<div class="inside design">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>EXPERIMENT DESIGN   /   APERTURE AND LOW-LABEL SETTINGS</div><div>16 / 17</div></div>
<h1>Would the pattern survive a new region?</h1>
<div class="sub">Separate facility recognition from finding its parts. A site labelled “refinery” still needs individual roof marks.</div>
<div class="content"><div class="steps"><div><small>01</small><h2>Choose one component</h2><div>Use APERTURE’s sites to sample tanks or basins. For kilns, compare within technology. Label matched negatives and ambiguous cases.</div></div><div><small>02</small><h2>Match sites before comparing</h2><div>Match width in native pixels, spacing, contrast, season and land use. Hold out geographic blocks. Require overlap across regions.</div></div><div><small>03</small><h2>Change the supervision budget</h2><div>Give each method the same 1%, 5%, 10%, 25% and 100% of training sites. Keep the evaluation labels fixed. Test prompts separately.</div></div><div><small>04</small><h2>Pick a decision rule</h2><div>Compare recall at a fixed false-alarm budget. Report merges, splits and invalid replies. Estimate uncertainty by resampling sites.</div></div></div><div class="note"><b>A country comparison needs more than two sites.</b> Balance object mix and training exposure before testing a regional effect.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://arxiv.org/abs/2609.38603">APERTURE ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv">SiFC locations ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/talk/#20">Sample gallery ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Read the study plan &nbsp;↗</a></div>
</div>

---

<div class="inside design">
<div class="top"><div class="flag"><em></em> SENTINEL LENS</div><div>YOUR TURN   /   BRING ONE SUCCESS AND ONE FAILURE</div><div>17 / 17</div></div>
<h1>Can you reverse the ranking again?</h1>
<div class="sub">Pick one positive patch and one control. Work in pairs, then exchange predictions before revealing the labels.</div>
<div class="content"><div class="steps"><div><small>01</small><h2>Choose the images</h2><div>Open Detection lab. Try the packed roofs or the Bihar kilns. Under “Try another model”, download one input at a time.</div></div><div><small>02</small><h2>Keep the prompt fixed</h2><div>Start a fresh chat per image. Copy the prompt exactly. Paste the returned point list into the lab and select “Score response”.</div></div><div><small>03</small><h2>Challenge your finding</h2><div>Compare learned SR with bicubic and native. Change the radius, then the prompt. Record which individual targets switch.</div></div><div><small>04</small><h2>Bring evidence</h2><div>Share the patch link, model, exact prompt, radius, matched points, misses and extras. Include a marked example that contradicts your hypothesis.</div></div></div><div class="note"><b>For the lab meeting,</b> explain which factor you would change next, and what observation would make you reject your explanation.</div></div>
<div class="foot"><div><a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/lab/watch.html">60-second demo ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://github.com/nipunbatra/sentinel-lens/blob/main/DETECTION.md">Code and scores ↗</a> &nbsp; · &nbsp; <a class="" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/talk/">Gallery ↗</a></div><a class="button" target="_blank" rel="noopener" href="https://nipunbatra.github.io/sentinel-lens/?lab=detect">Start the exercise &nbsp;↗</a></div>
</div>
