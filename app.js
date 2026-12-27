window.__MEDIA__ = {
  "photo1": "./assets/photo1.jpg",
  "photo2": "./assets/photo2.jpg",
  "photo3": "./assets/photo3.jpg",
  "photo4": "./assets/photo4.jpg",
  "photo5": "./assets/photo5.jpg",
  "headshot": "./assets/headshot.jpg",
  "cottonTex": "./assets/cottonTex.jpg",
  "folderTex": "./assets/folderTex.jpg",
  "deskTex": "./assets/deskTex.jpg",
  "grainTex": "./assets/grainTex.jpg"
};

/* ==========================================================================
       1. SUBTLE PENCIL-ON-PAPER & CARDSTOCK AUDIO
       ========================================================================== */
    class PaperAudio {
      constructor() {
        this.ctx = null;
        this.enabled = true;
        this.cottonBuf = null;
        this.paperBuf = null;
        this.lastGlide = 0;
      }

      init() {
        if (this.ctx) {
          if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
          return;
        }
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        try {
          this.ctx = new Ctx();
          this.build();
          if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        } catch {}
      }

      build() {
        const sr = this.ctx.sampleRate;
        const len = sr * 2;
        this.cottonBuf = this.ctx.createBuffer(1, len, sr);
        const c = this.cottonBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, env = 0.6, tgt = 0.6, cnt = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.06;
          b1 = 0.98 * b1 + w * 0.12;
          b2 = 0.85 * b2 + w * 0.28;
          if (cnt-- <= 0) {
            tgt = 0.35 + Math.random() * 0.85;
            cnt = Math.floor(sr * (0.0015 + Math.random() * 0.004));
          }
          env += (tgt - env) * 0.08;
          c[i] = (b0 + b1 + b2 + w * 0.35) * 0.14 * env;
        }

        this.paperBuf = this.ctx.createBuffer(1, len, sr);
        const p = this.paperBuf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.05 * w) / 1.05;
          p[i] = (last * 2.4 + w * 0.05) * 0.5;
        }
      }

      ready() {
        if (!this.enabled) return false;
        if (!this.ctx) this.init();
        if (!this.ctx) return false;
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return true;
      }

      pencil(duration = 0.16, vol = 0.042) {
        if (!this.ready() || !this.cottonBuf) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.cottonBuf;
        src.loop = true;
        src.playbackRate.value = 0.95 + Math.random() * 0.12;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.6;
        bp.frequency.setValueAtTime(2050 + Math.random() * 280, now);
        bp.frequency.exponentialRampToValueAtTime(2550, now + duration * 0.75);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(4100, now);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.016);
        g.gain.linearRampToValueAtTime(vol * 0.65, now + duration * 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        src.connect(bp);
        bp.connect(lp);
        lp.connect(g);
        g.connect(this.ctx.destination);
        src.start(now, Math.random() * 1.4, duration + 0.03);
        src.stop(now + duration + 0.04);
      }

      glide(vol = 0.034) {
        const t = performance.now();
        if (t - this.lastGlide < 120) return;
        this.lastGlide = t;
        if (!this.ready() || !this.paperBuf) return;

        const now = this.ctx.currentTime;
        const dur = 0.16;
        const src = this.ctx.createBufferSource();
        src.buffer = this.paperBuf;
        src.playbackRate.value = 0.94 + Math.random() * 0.1;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 0.9;
        bp.frequency.setValueAtTime(340, now);
        bp.frequency.exponentialRampToValueAtTime(720, now + dur * 0.65);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.028);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(this.ctx.destination);
        src.start(now, Math.random(), dur + 0.03);
        src.stop(now + dur + 0.04);
      }

      openSheet() {
        this.glide(0.044);
        setTimeout(() => this.pencil(0.14, 0.036), 110);
      }

      toggle() {
        this.enabled = !this.enabled;
        if (this.enabled) {
          this.init();
          this.pencil(0.18, 0.048);
        }
        return this.enabled;
      }
    }

    const audio = new PaperAudio();
    const media = (k) => (window.__MEDIA__ && window.__MEDIA__[k]) || '';

    const appEl = document.getElementById('portfolio-app');
    if (media('deskTex')) {
      const deskVal = `url("${media('deskTex')}")`;
      appEl.style.setProperty('--desk-tex', deskVal);
      document.body.style.backgroundImage = deskVal;
      document.body.style.backgroundSize = '460px 460px';
    }
    if (media('cottonTex')) {
      appEl.style.setProperty('--cotton-tex', `url("${media('cottonTex')}")`);
    }
    if (media('folderTex')) {
      appEl.style.setProperty('--folder-tex', `url("${media('folderTex')}")`);
    }
    if (media('grainTex')) {
      appEl.style.setProperty('--grain-tex', `url("${media('grainTex')}")`);
    }

    /* ==========================================================================
       2. CURATED PORTFOLIO SAMPLES, QUOTES & CURRICULUM VITAE
       ========================================================================== */
    const FOLDERS = [
      {
        id: 'poetry',
        label: 'Poetry',
        sunkenTitle: 'Poetry',
        roman: 'SEC. I',
        tabTop: 9,
        photo: 'photo4',
        headerLeft: 'SELECTED VERSE',
        conj: 'and',
        headerRight: 'PRIZE POEMS',
        deboss: 'Poetry',
        colophon: 'Excerpts from Terrain.org, Zone 3, The Shore, and Yīn Literary',
        entries: [
          {
            id: 'terrain-poems',
            metaLabel: 'PUBLISHED IN:',
            metaValue: 'Terrain.org · March 12, 2026 (16th Annual Contest Winner)',
            genre: 'Three Poems (Excerpts)',
            title: '“Affidavit for the Floodplain,” “because the world didn’t end,” & “Where the Reservoir Gave Us Its Last Three Coins”',
            poemPreview: 'I said I would not speak of the water but the water speaks in me, a brackish<br/>syllabary in the back of the throat. Says nothing of thirst. Says everything of the taking.',
            leftKey: 'Honor',
            leftVal: 'CONTEST WINNER',
            rightKey: 'Journal',
            rightVal: 'TERRAIN.ORG',
            byline: 'Winner of the Terrain.org 16th Annual Contest in Poetry — Judged by Blas Falconer',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPTS · THREE POEMS</span>
                <a class="inline-link" href="https://www.terrain.org/2026/poetry/hayden-park/" target="_blank" rel="noopener noreferrer">READ &amp; LISTEN AT TERRAIN.ORG ↗</a>
              </div>

              <h3>From “Affidavit for the Floodplain”</h3>
              <div class="verse-block">
                <div class="verse-stanza">
                  <span class="verse-line">I said I would not speak of the water but the water speaks in me, a brackish</span>
                  <span class="verse-line">syllabary in the back of the throat. Says nothing of thirst. Says everything of the taking.</span>
                  <span class="verse-line">This was the pact: for 12 kinds of meadow grass to prosper, the river</span>
                  <span class="verse-line">would keep its own counsel between the teeth of the levees,</span>
                  <span class="verse-line">the cottonwood seeds would remain a scripture for wind, not for currents.</span>
                  <span class="verse-line">A quiet husbandry of acreage and sky.</span>
                </div>
                <div class="verse-stanza">
                  <span class="verse-line">But the water is a poor negotiator, an apostate of every promise.</span>
                  <span class="verse-line">It comes now not as a cleansing but as an erasure of pigment. The world rendered down</span>
                  <span class="verse-line">to a single alluvial shade, a sepia stain over the property line.</span>
                  <span class="verse-line">It finds the flaw in the concrete foundation, the hairline fracture</span>
                  <span class="verse-line">that becomes a door. It enters not as a guest but as the deed-holder.</span>
                </div>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="section-ornament">§</div>

              <h3>From “because the world didn’t end”</h3>
              <div class="verse-block">
                <div class="verse-stanza">
                  <span class="verse-line">the year the butterflies were due, we waited.</span>
                  <span class="verse-line">my father, a man made of salvaged wood</span>
                  <span class="verse-line">taught me to find the north star</span>
                  <span class="verse-line">by following the arc of the dipper’s handle.</span>
                  <span class="verse-line">he never said what to do if the sky fell.</span>
                </div>
                <div class="verse-stanza">
                  <span class="verse-line">i remember the texture of a peach. the fuzz</span>
                  <span class="verse-line">against my teeth, the juice a modicum of forgiveness.</span>
                  <span class="verse-line">what does it mean to have a body? this,</span>
                  <span class="verse-line">i think, and the scar on my knee from dying young.</span>
                </div>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="section-ornament">§</div>

              <h3>From “Where the Reservoir Gave Us Its Last Three Coins”</h3>
              <div class="verse-block">
                <div class="verse-stanza">
                  <span class="verse-line">The water pulled back and offered up its dead:</span>
                  <span class="verse-line">a doll’s head, porcelain-crazed and eyeless,</span>
                  <span class="verse-line">a clutch of soda bottles thick with green algae,</span>
                  <span class="verse-line">a single patent leather shoe breathing mud.</span>
                  <span class="verse-line">And we walked the receding edge</span>
                  <span class="verse-line">as if it were the lip of a new planet, the ground still wet</span>
                  <span class="verse-line">with a memory of being submerged.</span>
                </div>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="editorial-quote">
                <span class="quote-rubric">CONTEST CITATION — JUDGE BLAS FALCONER:</span>
                <p>“Structurally, sonically, and imaginatively, the work pushes against its own boundaries, reaching toward larger ecological and communal concerns while remaining grounded in precise, intimate details... Together, the poems consider individual loss alongside broader environmental grief, allowing personal histories and shared futures to coexist in a single, steady vision.”</p>
              </div>

              <div class="source-dispatch">
                <span class="source-dispatch-label">Full texts and author audio recordings published in <i>Terrain.org</i> (March 12, 2026).</span>
                <a class="source-dispatch-link" href="https://www.terrain.org/2026/poetry/hayden-park/" target="_blank" rel="noopener noreferrer">READ FULL POEMS AT TERRAIN.ORG ↗</a>
              </div>
            `
          },
          {
            id: 'saw-whet',
            metaLabel: 'PUBLISHED IN:',
            metaValue: 'Zone 3 · Volume 40, Issue 1',
            genre: 'Prose Poem (Excerpt)',
            title: 'Saw-Whet',
            poemPreview: 'To the barn owl who lived in the hayloft for a winter, or maybe you were only a rumor the farmhands started, something to give the cold a shape other than our own. I never saw you, not once, which is why I’m writing.',
            leftKey: 'Form',
            leftVal: 'PROSE POEM',
            rightKey: 'Journal',
            rightVal: 'ZONE 3 PRESS',
            byline: 'By Hayden Park — Published in Zone 3, Volume 40, Issue 1',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · PROSE POEM</span>
                <a class="inline-link" href="https://zone3press.com/poetry-entries/saw-whet/" target="_blank" rel="noopener noreferrer">READ COMPLETE POEM IN ZONE 3 ↗</a>
              </div>

              <p><span class="lead-caps">To the barn owl</span> who lived in the hayloft for a winter,</p>
              <p>or maybe you were only a rumor the farmhands started, something to give the cold a shape other than our own. I never saw you, not once, which is why I’m writing. Do you know they sold the place? Tore down the stalls, even the one where the paint mare foaled, the one I caulked myself with wool and tar that November it got so bad the pipes burst twice. I imagine you’d be gone by now anyway. I imagine you have no concept of property, of the deed changing hands, of the For Sale sign leaning against the gate for months, its red bleeding onto the rust.</p>
              <p>I’m not writing to ask you to remember the smell of wet alfalfa or the sound of the tin roof contracting in the zero-degree air, a sound like a pistol shot that used to make me sit bolt upright in my bed a half-mile away. I’m writing because the man who bought it, he called me, asked about the wiring in the tack room. He said he found a pile of pellets beneath the rafters, <span class="dotted-ref">papery skulls thin as eggshells and spines like tiny zippers</span>, and wanted to know what kind of pest I’d let take over. And I wanted to say, <span class="boxed-phrase">that’s not a pest, that is the ghost of something I waited for</span>, that’s the evidence of a life that carried on without my witness.</p>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="source-dispatch">
                <span class="source-dispatch-label">Published in <i>Zone 3</i> (Austin Peay State University), Vol. 40, Issue 1.</span>
                <a class="source-dispatch-link" href="https://zone3press.com/poetry-entries/saw-whet/" target="_blank" rel="noopener noreferrer">READ FULL POEM AT ZONE 3 ↗</a>
              </div>
            `
          },
          {
            id: 'last-photograph-of-god',
            metaLabel: 'PUBLISHED IN:',
            metaValue: 'The Shore Poetry',
            genre: 'Poem (Excerpt)',
            title: 'Last Photograph of God',
            poemPreview: 'my brother said he found god in the bottom of a tub<br/>of vanilla bean Häagen-Dazs, called me collect<br/>from a payphone that still worked, somehow, in Barstow.',
            leftKey: 'Form',
            leftVal: 'LYRIC NARRATIVE',
            rightKey: 'Journal',
            rightVal: 'THE SHORE',
            byline: 'By Hayden Park — Published in The Shore Poetry',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · OPENING LINES</span>
                <a class="inline-link" href="https://www.theshorepoetry.org/hayden-park-last-photograph-of-god" target="_blank" rel="noopener noreferrer">READ COMPLETE POEM AT THE SHORE ↗</a>
              </div>

              <div class="verse-block">
                <div class="verse-stanza">
                  <span class="verse-line">my brother said he found god in the bottom of a tub</span>
                  <span class="verse-line">of vanilla bean Häagen-Dazs, called me collect</span>
                  <span class="verse-line">from a payphone that still worked, somehow, in Barstow.</span>
                  <span class="verse-line">said he looked like a frozen black star,</span>
                  <span class="verse-line">and i said what are you on this time, Ricky,</span>
                  <span class="verse-line">and he said no, listen, you gotta see this thing.</span>
                  <span class="verse-line">his voice was the sound of tires on gravel</span>
                  <span class="verse-line">just before the turn. he asked if i remembered</span>
                  <span class="verse-line">the time dad took the training wheels off my schwinn</span>
                  <span class="verse-line">and just let go at the top of the hill.</span>
                </div>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="source-dispatch">
                <span class="source-dispatch-label">Published in <i>The Shore Poetry</i>.</span>
                <a class="source-dispatch-link" href="https://www.theshorepoetry.org/hayden-park-last-photograph-of-god" target="_blank" rel="noopener noreferrer">READ FULL POEM AT THE SHORE ↗</a>
              </div>
            `
          },
          {
            id: 'sky-a-body-back',
            metaLabel: 'PUBLISHED IN:',
            metaValue: 'Yīn Literary · Issue #01',
            genre: 'Poem (Excerpt)',
            title: 'I promise the sky a body back',
            poemPreview: 'i have learned that survival is a verb with a limp,<br/>it drags its bright foot through dust and still<br/>looks at the horizon like a door it can unhinge.',
            leftKey: 'Form',
            leftVal: 'POEM',
            rightKey: 'Journal',
            rightVal: 'YĪN LITERARY',
            byline: 'By Hayden Park — Published in Yīn Literary',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · THREE STANZAS</span>
                <a class="inline-link" href="https://www.yinliterary.net/hayden-park" target="_blank" rel="noopener noreferrer">READ COMPLETE POEM AT YĪN LITERARY ↗</a>
              </div>

              <div class="verse-block">
                <div class="verse-stanza">
                  <span class="verse-line">i practice leaving in a mirror with no borders,</span>
                  <span class="verse-line">sliding the mouth off words like the husk of a sunseed.</span>
                  <span class="verse-line">it is this: i want to be alive and allowed.</span>
                  <span class="verse-line">i say it again, softer, as if the soft will let me.</span>
                </div>
                <div class="verse-stanza">
                  <span class="verse-line">someone calls me by the wrong name and the air thins.</span>
                  <span class="verse-line">i try on the syllables, they wilt in my throat,</span>
                  <span class="verse-line">a garland tired of its own perfume.</span>
                  <span class="verse-line">i have learned that survival is a verb with a limp,</span>
                  <span class="verse-line">it drags its bright foot through dust and still</span>
                  <span class="verse-line">looks at the horizon like a door it can unhinge.</span>
                </div>
                <div class="verse-stanza">
                  <span class="verse-line">some nights i bring my shadow to the sink</span>
                  <span class="verse-line">and wash it carefully, the way grief</span>
                  <span class="verse-line">washes a small stone found in the mouth of a river,</span>
                  <span class="verse-line">until it remembers how to be held without cutting.</span>
                </div>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="source-dispatch">
                <span class="source-dispatch-label">Published in <i>Yīn Literary</i>.</span>
                <a class="source-dispatch-link" href="https://www.yinliterary.net/hayden-park" target="_blank" rel="noopener noreferrer">READ FULL POEM AT YĪN LITERARY ↗</a>
              </div>
            `
          }
        ]
      },
      {
        id: 'essays',
        label: 'Essays',
        sunkenTitle: 'Essays',
        roman: 'SEC. II',
        tabTop: 15,
        photo: 'photo2',
        headerLeft: 'ESSAYS, CRITICISM',
        conj: 'and',
        headerRight: 'CONVERSATION',
        deboss: 'Essays',
        colophon: 'Creative nonfiction, cultural criticism, and literary conversation',
        entries: [
          {
            id: 'malahat-physics',
            metaLabel: 'FEATURED IN:',
            metaValue: 'The Malahat Review · Issue #234 (Constance Rooke CNF Prize)',
            genre: 'Prize Essay & Interview',
            title: '“The First Law of Adoptee Physics” & Identity as Contradiction',
            summary: 'Winner of the 2025 Constance Rooke Creative Nonfiction Prize. Selected lines and reflections with interviewer Tori Gosse on musical clefs, adoption files, quantum superposition, and leaving dissonance unresolved.',
            leftKey: 'Honor',
            leftVal: 'CONSTANCE ROOKE PRIZE',
            rightKey: 'Journal',
            rightVal: 'THE MALAHAT REVIEW',
            byline: 'The Malahat Review, Issue #234 — Winner of the 2025 Constance Rooke Creative Nonfiction Prize (Judged by Siavash Saadlou)',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED LINES &amp; INTERVIEW QUOTES</span>
                <a class="inline-link" href="https://www.malahatreview.ca/interviews/park_interview2.html" target="_blank" rel="noopener noreferrer">READ INTERVIEW AT THE MALAHAT REVIEW ↗</a>
              </div>

              <p><span class="lead-caps">Awarded the 2025</span> Constance Rooke Creative Nonfiction Prize in <i>The Malahat Review</i> (Issue #234, Spring 2026), “The First Law of Adoptee Physics” threads violin acoustics, quantum superposition, and bureaucratic adoption records—holding in simultaneous tension the proposition <span class="dotted-ref">“my parents are my parents. My parents are not my parents.”</span></p>

              <div class="editorial-quote">
                <span class="quote-rubric">ON THE G-CLEF, THE VIOLIN, AND ORIGIN:</span>
                <p>“I remembered learning about clefs as a kid, how the G-clef doesn’t make any sound at all. It’s just a marker that says, ‘this note is G, figure out everything else from there.’ And something clicked because that’s exactly what my Korean name felt like. <i>Hyoeun</i> was this designation placed on me by a woman I’ll never know, and even though she left the next day, that name became the reference point for everything.”</p>
                <p>“The F-hole is a wound cut into the instrument, but it’s the wound that lets the sound out. That’s my adoption file, this tiny opening through which the only story I have about my origins escapes. The bridge bears all this tension between the strings and the body, and that’s the space between my two identities, Korean and American, holding everything taut.”</p>
              </div>

              <div class="editorial-quote">
                <span class="quote-rubric">ON SUPERPOSITION &amp; REFUSING NEAT RESOLUTION:</span>
                <p>“The sentence <span class="boxed-phrase">‘Thank you. And also, how could you?’</span> was the hardest thing I’ve ever written. It felt like betrayal in every direction... But I also knew it was the truest sentence in the essay. If I’d softened it or tried to make it resolve into something neater, the whole piece would have been a lie.”</p>
                <p>“In music, dissonance isn’t a mistake you have to fix. It’s tension that creates meaning. Some of the most gorgeous moments in Sibelius Violin Concerto are the more dissonant double stops. I wanted the essay to end like that. Not with a nice tidy chord, but with the dissonance still ringing.”</p>
              </div>

              <div class="editorial-quote">
                <span class="quote-rubric">ON DOCUMENTARY COLDNESS &amp; LYRIC PROSE:</span>
                <p>“The facts had to stay ugly... ‘Mother: Office worker, single, good health. Father: Unknown.’ That’s it. That’s half my genetic history reduced to one word: Unknown. I wasn’t going to pretty that up or bury it in metaphor because the starkness is part of the truth... The poetry isn’t ornament. It’s an attempt to make the information land the way it lands in my actual life.”</p>
              </div>

              <div class="source-dispatch">
                <span class="source-dispatch-label">“Identity as Contradiction: Tori Gosse interviews Hayden Park,” <i>The Malahat Review</i>.</span>
                <a class="source-dispatch-link" href="https://www.malahatreview.ca/interviews/park_interview2.html" target="_blank" rel="noopener noreferrer">READ FULL INTERVIEW ↗</a>
              </div>
            `
          },
          {
            id: 'before-the-water-gets-warm',
            metaLabel: 'COMPOSED IN:',
            metaValue: 'December 2026 · Ars Poetica',
            genre: 'Personal Essay',
            title: "Before the Water Gets Warm",
            summary: 'An ars poetica on the small dishonesties of verse, and the temptation to mistake restraint for truth: “Ten clean syllables can make an ugly afternoon look calm.”',
            leftKey: 'Form',
            leftVal: 'ARS POETICA',
            rightKey: 'Format',
            rightVal: 'COMPLETE ESSAY',
            byline: 'By Hayden Park — December 2026',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>COMPLETE ESSAY · ARS POETICA</span>
                <span>DECEMBER 2026</span>
              </div>

              <p><span class="lead-caps">What is poetry even worth to anybody now?</span> In this New York apartment, the water out of the shower takes forever to get warm, four or five minutes most nights, and it's a bit of a spectacle how long I sit naked on the bed with my laptop out while the water runs in the bathroom down the hall.</p>

              <p>Monday, I tried putting down an ars poetica of my own when I opened a blank file before bed. When I was younger I thought poets were better than regular people at saying what happened to them. Without any clothes on tonight, Monday's page doesn't sound true to me at all. People in school talked about verse and left every bad motive out at the door—poets didn't flatter themselves, they'd said, none of the cheap excuses ever counted in real poetry—and so we read pastoral elegies and learned the meters, read about Grecian urns, read about daffodils, about tigers in the night and albatrosses hung around a neck, about two roads and woods in snow.</p>

              <p>On my own laptop I cut out my bad temper all week. Ten clean syllables can make an ugly afternoon look calm. Everybody in school repeats "A poem should not mean / But be" from MacLeish, and nobody repeats "Not true" six lines above "But be." MacLeish puts the word "should" on one short page six times. In twelfth grade my teacher was given to the exhausting and puzzling habit of assigning memory drills. As worksheets were passed around, I copied notes with one hand and held a poetry book under my desk with the other. My grades probably suffered, yet my teachers were kind enough to overlook it, and in that way I read Bishop and Frank O'Hara over and over and over again; in that way, in fact, I read just about every modern poet I could get my hands on—except Archibald MacLeish, mostly because his famous school poem was the only page everyone in class was told to admire.</p>

              <p>Sometimes I'm stoic and forgiving in my stanzas. Other times, heat rises up my neck and I fall uncharacteristically silent on the page. Often, I'm wearing a giant wool sweater at my desk, because even in the grip of melodrama it's important to have warm elbows in December. I never yell in verse or say, how dare they. In some of my own drafts, the person I'm mad at doesn't even know that I'm mad. I come home on a night when nobody's around and fix my line breaks before scrubbing the entire counter, including the toaster tray. That's the kind of poet I am in my notebook: the kind who, when slighted by the pettiest remark she ever heard at supper, comes home and scrubs a couplet and the toaster tray. What poise under fire! What grandeur of spirit! I don't know why I'd tell the whole truth in iambic meter when I'm reluctant to tell it at dinner for the sake of basic household peace.</p>

              <p>When poets admit to bad motives they like to admit to the smallest ones—for instance, in three of my autumn drafts my speaker forgets a Sunday phone call from home out of sheer laziness and vanity and an unwillingness to separate grief from its old polite friend restraint. Putting a small slight in stanza one is coasting through a sentence—a minor enough dodge on paper, yet a dodge all the same. Speaking for myself, the whole reason I still write verse is not to coast through my entire week. Still, it's easy to admit that one clumsy line makes me wince; less easy to face the fact that in my folder there are whole stanzas, whole fights, whole evenings through which I coasted and for which MacLeish's "Not true" six lines above "But be" is truly the accurate term.</p>

              <p>All semester I've been able to cheer myself up on dull weekdays by hoarding scraps of verse in which nobody talks in office English at all. Sometimes I find four lines by Elizabeth Bishop scribbled down the side of a receipt. Other days I read Frank O'Hara buying a bottle of Strega and a little Verlaine on Sixth Avenue right before everyone in the 5 Spot stops breathing. Occasionally, one short line ruins my whole afternoon.</p>

              <p>Auden called Yeats "silly like us" in his elegy and wrote four lines down how "poetry makes nothing happen." He puts "Yourself" right after rich women and physical decay two lines above "poetry makes nothing happen" too. Five lines below that, Auden puts poetry down in a valley where "executives" never want to tamper. Frost ended "The Oven Bird" with "a diminished thing" under highway dust. Nobody puts "a diminished thing" up on an office wall in Manhattan.</p>

              <p>Yeats complained in verse that spending hours stitching and unstitching one short line looked lazier than scrubbing flagstones on marrow-bones to "the noisy set" of "bankers, schoolmasters, and clergymen." The shower in the bathroom is finally hot now. I go in the bathroom to wash my hair and sit back down on my bed in a towel. I don't even comb my hair out before I reach for my laptop again. I don't even wash my own apartment floor unless company is coming over. Nobody in "the noisy set" asked me for an ars poetica anyway. My hair gets the bath towel wet on my shoulders. I toss Monday's sanctimonious page in the trash on my laptop and start over from the top.</p>
            `
          },
          {
            id: 'essay-application',
            metaLabel: 'COMPOSED IN:',
            metaValue: 'December 27, 2025 · Cultural Criticism',
            genre: 'Cultural Criticism (Excerpt)',
            title: 'The Application',
            summary: 'On the admissions industrial complex and the art of self-commodification: “The standing out is also the fitting in. You must be distinctive in a way that is recognizable. You must be original in a way that conforms.”',
            leftKey: 'Form',
            leftVal: 'CULTURAL ESSAY',
            rightKey: 'Format',
            rightVal: 'EXCERPT',
            byline: 'By Hayden Park — “On the admissions industrial complex and the art of self-commodification”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · CULTURAL CRITICISM</span>
                <span>DECEMBER 2025</span>
              </div>

              <p><span class="lead-caps">The prompt asks</span> you to describe a challenge you have faced and what you learned from it. The challenge cannot be too challenging—nothing so dark that the admissions officer worries about your stability, nothing so traumatic that it overshadows your achievements—but it cannot be too trivial either, cannot be the time you lost the soccer championship and learned the value of teamwork. The challenge must be specific but universalizable, personal but not uncomfortably so, difficult but surmounted. You must have grown. The growing is the point. The essay is a story of growth, and the growth must be legible, and the legibility must be achieved in six hundred and fifty words.</p>

              <p>The process is so normalized that its strangeness rarely registers. We are asking seventeen-year-olds to package themselves as products, to identify their “unique value proposition,” to articulate their “personal brand” in a series of essays that will be read for ninety seconds by exhausted professionals in windowless rooms. We are asking them to do this at the precise moment when the self is most in flux, when <span class="dotted-ref">identity is a question rather than an answer</span>, when the authentic and the performed are hopelessly entangled. <span class="boxed-phrase">The demand for authenticity is itself a performance.</span> You must seem genuine. The seeming is the skill.</p>

              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'essay-cozy',
            metaLabel: 'COMPOSED IN:',
            metaValue: 'December 27, 2025 · Cultural Criticism',
            genre: 'Cultural Criticism (Excerpt)',
            title: 'The Cozy Industrial Complex',
            summary: 'On farming simulators and the fantasy of productive rest: “The game, which presents itself as an escape from capitalist drudgery, has become indistinguishable from work. I am optimizing. I am grinding. I have spreadsheets open in another tab.”',
            leftKey: 'Form',
            leftVal: 'CULTURAL ESSAY',
            rightKey: 'Format',
            rightVal: 'EXCERPT',
            byline: 'By Hayden Park — “On farming simulators and the fantasy of productive rest”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · CULTURAL CRITICISM</span>
                <span>DECEMBER 2025</span>
              </div>

              <p><span class="lead-caps">The harvest is in.</span> After three in-game seasons of watering crops, wooing villagers, and descending into monster-infested mines, my pixelated farmer stands at the edge of her plot, surveying rows of ancient fruit and starfruit, a dog at her heels, a barn full of void chickens clucking contentedly behind her. I am twenty hours into <i>Stardew Valley</i>, the 2016 farming simulator that has sold thirty million copies worldwide, and I have begun to feel a creeping unease. The game, which presents itself as an escape from capitalist drudgery, has become indistinguishable from work. <span class="boxed-phrase">I am optimizing. I am grinding. I have spreadsheets open in another tab.</span></p>

              <p>What these games sell is not exactly pleasure. It is something closer to relief. The promise is that you will play them at the end of a long day and feel not stimulated, but soothed; not entertained, but restored. Yet in the worst months of the pandemic, logging thirty-some hours building a fake island while unable to leave my real house, I remember the queasy feeling that would descend—the <span class="dotted-ref">simulation of pastoral labor</span> stepping in precisely where unstructured rest had become intolerable.</p>

              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'essay-lore-friendship',
            metaLabel: 'COMPOSED IN:',
            metaValue: 'December 27, 2025 · Cultural Criticism',
            genre: 'Two Essay Samples',
            title: '“The Lore Economy” & “The Friendship Problem”',
            summary: 'Selected samples on vernacular mythology, romantic and social exhaustion, and why contemporary culture reads every ordinary life as a text awaiting excavation.',
            leftKey: 'Form',
            leftVal: 'ESSAYS',
            rightKey: 'Samples',
            rightVal: 'TWO EXCERPTS',
            byline: 'By Hayden Park — Selected Essays in Cultural Criticism',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>TWO EXCERPTS · CULTURAL CRITICISM</span>
                <span>DECEMBER 2025</span>
              </div>

              <h3>From “The Lore Economy”</h3>
              <p><span class="lead-caps">Lore is the word</span> of the moment. Once confined to fantasy novels and tabletop games—the lore of Middle-earth, the lore of the Forgotten Realms—it has migrated into the vernacular, where it now attaches to almost anything. A celebrity couple’s relationship has lore. A friend group’s inside jokes constitute lore. Your ex’s new girlfriend, the one with the podcast, has lore you can investigate if you scroll back far enough. The word implies depth, history, a hidden architecture beneath the surface of events. To say something has lore is to say it rewards study.</p>
              <p>I am describing a joke, but I am also describing a mode of engagement that has become dominant. <span class="boxed-phrase">To participate in culture now is to treat culture as a text to be excavated.</span> Everything has lore because we have decided to look at everything as though it does.</p>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="section-ornament">§</div>

              <h3>From “The Friendship Problem”</h3>
              <p><span class="lead-caps">Am I lonely?</span> The question is harder to answer than it should be. I have people I love and who love me. I have the group chat, even if the group chat is dying. I have a family and teachers and classmates I enjoy. But I also have a persistent sense that something is missing, that the texture of my social life is thinner than it should be. The loneliness, if that is what it is, does not announce itself. It is more like a <span class="dotted-ref">background hum</span>, a frequency I have grown so accustomed to that I forget it is there until some moment—a Friday night with no plans, a holiday spent scrolling through other people’s gatherings—forces it into audibility.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          }
        ]
      },
      {
        id: 'fiction',
        label: 'Fiction',
        sunkenTitle: 'Fiction',
        roman: 'SEC. III',
        tabTop: 22,
        photo: 'photo1',
        headerLeft: 'FICTION, SCREEN',
        conj: 'and',
        headerRight: 'STAGE',
        deboss: 'Fiction',
        colophon: 'Novels, novellas, short stories, stage plays, and recorded readings',
        noteHtml: `
          <div class="meta-stack" style="margin-bottom:8px;">
            <span class="meta-label-mono">AUTHOR’S NOTE ON GENRE:</span>
          </div>
          <p>Poetry and fiction are my two favorite genres, though I have also written screenplays and stage plays, and directed a film in high school. Below are brief selected excerpts from longer manuscripts, stories, dramatic works, and recorded readings.</p>
        `,
        entries: [
          {
            id: 'youngarts-reading',
            metaLabel: 'PERFORMED AT:',
            metaValue: '2026 National YoungArts Week · Writing • Fiction',
            genre: 'Recorded Fiction Reading',
            title: 'The Unplayed Second Part (YoungArts Fiction Reading)',
            summary: 'Live fiction reading for 2026 National YoungArts Week, paired with original artwork “Half-Assembly.” At the conservatory keyboard, Leo Fallon confronts Madame Sookova over Liszt, violence, and restraint.',
            leftKey: 'Honor',
            leftVal: 'YOUNGARTS DISTINCTION',
            rightKey: 'Watch',
            rightVal: 'YOUTUBE RECORDING',
            byline: 'From “The Unplayed Second Part” by Hayden Park — 2026 National YoungArts Week (Image: “Half-Assembly” by Hayden Park)',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>2026 NATIONAL YOUNGARTS WEEK · FICTION READING</span>
                <a class="inline-link" href="https://www.youtube.com/watch?v=8yY7K0AmC5w" target="_blank" rel="noopener noreferrer">WATCH ON YOUTUBE ↗</a>
              </div>

              <p><span class="lead-caps">Performed by Hayden Park</span> during 2026 National YoungArts Week (Winner with Distinction in Writing • Fiction), this recorded excerpt from “The Unplayed Second Part” follows pianist Leo Fallon into a studio lesson where technical ferocity collides with musical architecture, accompanied by Hayden’s visual piece <i>“Half-Assembly.”</i></p>

              <div class="editorial-quote">
                <span class="quote-rubric">SPOKEN EXCERPT — FROM “THE UNPLAYED SECOND PART”:</span>
                <p>“Stop,” Sookova said. She did not raise her voice; she never needed to. The silence after the chord hung in the rafters like plaster dust.</p>
                <p>“You are a brawler, Mr. Fallon. You sit at the bench as though the keyboard owed you money. <span class="boxed-phrase">Liszt is not your enemy. He is your partner.</span> He has given you a map to a very specific, very beautiful, very dangerous place. But you—you have chosen to set the map on fire and scream in the dark.”</p>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="source-dispatch">
                <span class="source-dispatch-label"><i>Hayden Park | Writing • Fiction | 2026 National YoungArts Week</i> — Official YoungArts video archive.</span>
                <a class="source-dispatch-link" href="https://www.youtube.com/watch?v=8yY7K0AmC5w" target="_blank" rel="noopener noreferrer">WATCH FULL READING ON YOUTUBE ↗</a>
              </div>
            `
          },
          {
            id: 'ephemeris',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Short Story · ~3,250 Words',
            genre: 'Short Fiction (Excerpt)',
            title: 'Ephemeris',
            summary: '“The comet Reuben Jago saw from the cliff above Cadgwith, in the last week of January 1910, was not Halley’s comet. His father told him it was, and he believed it for seventy-six years.”',
            leftKey: 'Form',
            leftVal: 'SHORT STORY',
            rightKey: 'Setting',
            rightVal: 'CORNWALL, 1910',
            byline: 'By Hayden Park — Opening Excerpt from “Ephemeris”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · SHORT FICTION</span>
                <span>27 JANUARY 1910 · COMET C/1910 A1</span>
              </div>

              <p><i>ephemeris</i> (n.): a table giving the calculated positions of a heavenly body at regular intervals of time. From the Greek <i>ephēmeros</i>, lasting only a day.</p>

              <p><span class="lead-caps">The comet Reuben Jago</span> saw from the cliff above Cadgwith, in the last week of January 1910, was not Halley’s comet. His father told him it was, and he believed it for seventy-six years.</p>
              <p>Nobody had predicted it. Diamond miners in the Transvaal were the first to see it, before sunrise on the twelfth of the month, already as bright as the brightest stars and trailing a tail; a few days later it could be seen at noon beside the sun, and by the end of January it had swung north into the evening skies of Europe, where the newspapers had been promising a comet since the autumn. People took the one they were given. In Cornwall it stood in the west after sunset with its tail flung up and back, like spray off a rock in the instant before it falls.</p>
              <p>“That’s Halley’s,” his father said. He had pulled an oar in the Cadgwith boat the night the <i>Suevic</i> went ashore, and he spoke about the sky in the voice he used for the sea, as a thing that belonged to everybody and would kill a fool. “He comes round once in a man’s life. Some get him twice.” He put his hand on the back of Reuben’s neck and turned the boy’s head a little to the left, as he would put the tiller over. <span class="boxed-phrase">“Don’t look straight at ’im. Look off to the side of him, and you’ll see how long he is.”</span></p>
              <p>Reuben looked off to the side, and the tail went on up the sky past where it ought to have stopped, and on past that, until he could not tell where it ended and the cold began. When he looked at it straight again it shrank back to its old size.</p>
              <p>The water butt by the back door froze that night, and in the morning his mother broke the ice on it with the poker. Reuben kept the two things together for the rest of his life, <span class="dotted-ref">the comet and the crack of the poker on the ice</span>, and it never once occurred to him that between them they made a date.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'slavyanka',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Novel Manuscript · Chapter 1 (~27,000 Words)',
            genre: 'Novel (Excerpt)',
            title: 'Slavyanka',
            summary: '“My mother kept a portrait of the Tsar in the kitchen, over the bread box, and she dusted it on Saturdays whether it needed dusting or not. This was 1968, in Slavyanka, which the American maps still called Bodega Bay, out of spite or habit, nobody knew which anymore.”',
            leftKey: 'Form',
            leftVal: 'NOVEL EXCERPT',
            rightKey: 'Setting',
            rightVal: 'SLAVYANKA, 1968',
            byline: 'By Hayden Park — Opening Excerpt from the Novel “Slavyanka”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · NOVEL</span>
                <span>CHAPTER ONE</span>
              </div>

              <p><span class="lead-caps">My mother kept</span> a portrait of the Tsar in the kitchen, over the bread box, and she dusted it on Saturdays whether it needed dusting or not. This was 1968, in Slavyanka, which the American maps still called Bodega Bay, out of spite or habit, nobody knew which anymore. I was fourteen and I hated the portrait, not for any political reason, I had no politics, but because his eyes were painted looking slightly to the left and it made him seem bored with us. My father worked at the cannery like everyone’s father. On Sundays we drove the coast road south toward the border crossing at Tomales, where the American radio towers blinked on the far hills, and my father would point at them and say they were counting our cows, which was not funny the first time and got less funny every year, and he laughed every time. I thought about Katya Morozova, who sat two rows up in school and had once borrowed my pencil and never given it back. I thought about whether the cannery would take me at sixteen the way it took my brother. That was mostly what there was.</p>
              <p>The portrait was not even of the right man, according to my grandmother. The man in the portrait was Vladimir Kirillovich, who lived in France and had never been Tsar of anything, and who my grandmother said had no right to the title on account of his father, who wore a red armband in February of 1917 and marched his sailors over to the revolution before anyone made him. She would say this while my mother dusted. My mother would keep dusting. It went on like that for years, my grandmother saying the man’s father was a traitor and my mother running the cloth along the top of the frame, and neither of them ever raised her voice, and the portrait stayed where it was.</p>
              <p>What I want to put down about that year is not the history. The history is in the library with the gull droppings on it. What I want to put down is <span class="dotted-ref">the smell of the cannery when the wind came from the north</span>, which was most days, fish and steam and something sweeter under it, machine oil maybe, and how we did not notice it unless we had been away up the river for a week, and came back, and there it was, <span class="boxed-phrase">the smell of everyone we knew.</span></p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'relative-light-units',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Novel Manuscript · Chapter 1 (~28,000 Words)',
            genre: 'Novel (Excerpt)',
            title: 'Relative Light Units',
            summary: '“The woman in 14C had been dead nineteen days when the property manager finally called us, and the first thing he wanted to know was whether we billed hourly or flat. I told him hourly plus disposal.”',
            leftKey: 'Form',
            leftVal: 'NOVEL EXCERPT',
            rightKey: 'Setting',
            rightVal: 'CENTRAL VALLEY, CA',
            byline: 'By Hayden Park — Opening Excerpt from the Novel “Relative Light Units”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · NOVEL</span>
                <span>CHAPTER ONE</span>
              </div>

              <p><span class="lead-caps">The woman in 14C</span> had been dead nineteen days when the property manager finally called us, and the first thing he wanted to know was whether we billed hourly or flat. I told him hourly plus disposal. Disposal runs by the box, seventy-five a box, and he asked how many boxes, and I said I couldn’t know that until I saw the unit, and he sighed like I was the one who let a tenant sit through most of a July. We drove out from the Manteca shop with the windows down because Reuben had microwaved fish again. The complex was called Almond Terrace. There were no almonds and no terrace, just carports and a pool with a chain through the gate.</p>
              <p>Reuben came around the van with the respirators and the box of nitrile gloves, and Kayla, who had been with us five months at that point, stood looking up at the second floor with her hand shading her eyes.</p>
              <p>“Which window,” she said.</p>
              <p>“The one with the flies,” Reuben said.</p>
              <p>You could see them from the ground. Between the glass and the vertical blinds there was a <span class="dotted-ref">dark shifting fringe, like the window had grown a hem</span>. New people always look. There’s no rule against looking.</p>
              <p>I’m not going to describe the whole thing. That’s for the photographs, which the insurance company gets, and which nobody else should want. <span class="boxed-phrase">I’ll say the unit was neat. That surprises people.</span> Nineteen days sounds like a story about somebody whose life was already a disaster, and mostly it isn’t. Mostly it’s a clean kitchen and a dish rack with one plate and one glass, and mail in a basket, and a wall calendar still on the last month the person was alive, with little notes in the squares.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'novella-gabe',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Novella · Section I (~10,900 Words)',
            genre: 'Novella (Excerpt)',
            title: 'Gabe',
            summary: '“My brother Gabe had been dead nine days when I found the turtle in his freezer. It was a painted turtle, about the size of a softball, and it was in a gallon Ziploc next to a bag of frozen peas and a pint of Tillamook marionberry ice cream...”',
            leftKey: 'Form',
            leftVal: 'NOVELLA',
            rightKey: 'Setting',
            rightVal: 'STOCKTON, CA',
            byline: 'By Hayden Park — Opening Excerpt from “Gabe: A Novella”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · NOVELLA</span>
                <span>SECTION I</span>
              </div>

              <p><span class="lead-caps">My brother Gabe</span> had been dead nine days when I found the turtle in his freezer.</p>
              <p>It was a painted turtle, about the size of a softball, and it was in a gallon Ziploc next to a bag of frozen peas and a pint of Tillamook marionberry ice cream that was so freezer-burned the lid had gone white. The turtle was on its back. Its legs were tucked in. It looked like it had been dead a while before somebody put it in there, but I don’t know anything about turtles so I could be wrong.</p>
              <p>I stood in Gabe’s kitchen holding this frozen turtle and thought, what the hell were you doing with a turtle.</p>
              <p>This was in August, in Stockton, which, if you’ve never been, is a city in California’s Central Valley that people from San Francisco feel sorry for and people from Bakersfield feel superior to. It’s the kind of city that shows up in news articles about housing prices and foreclosure rates and once, memorably, bankruptcy. People who live there don’t talk about it the way the articles do. <span class="dotted-ref">They talk about it the way you talk about a relative who embarrasses you at restaurants</span> but who you’d defend if anyone else said a word against them.</p>
              <p>Gabe was thirty-nine when he died. I’m thirty-four. He was my only sibling. He died of a heart attack on a Tuesday morning in the parking lot of the AutoZone on Pacific Avenue. <span class="boxed-phrase">He had gone in to buy windshield wipers.</span> When the paramedics arrived he was sitting in his truck with his head against the steering wheel and the wipers in the passenger seat, still in the packaging.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'consideration',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Novel Manuscript · Part One (~59,000 Words)',
            genre: 'Novel (Excerpt)',
            title: 'Consideration',
            summary: '“On the Saturday afternoon before the Rutgers program began, Julian Kenyon lost three pounds of water in forty minutes on the rubber mats at Boccella’s Gym in Pennsauken, and then drove home to eat flank steak with his girlfriend’s parents.”',
            leftKey: 'Form',
            leftVal: 'NOVEL EXCERPT',
            rightKey: 'Part I',
            rightVal: 'PENNSAUKEN, NJ',
            byline: 'By Hayden Park — Excerpt from Part One (“The Delaware and the Turnpike”) of “Consideration”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · NOVEL</span>
                <span>PART ONE · THE DELAWARE AND THE TURNPIKE</span>
              </div>

              <p><i>con·sid·er·a·tion</i> (n., Law): The mutual exchange of legal value, a bargained-for benefit, or a detriment between parties that makes a contract legally binding (<i>quid pro quo</i>). Without it, a promise is generally treated as an unenforceable gift.</p>

              <p><span class="lead-caps">On the Saturday</span> afternoon before the Rutgers program began, Julian Kenyon lost three pounds of water in forty minutes on the rubber mats at Boccella’s Gym in Pennsauken, and then drove home to eat flank steak with his girlfriend’s parents.</p>
              <p>The gym occupied the rear half of a cinder-block warehouse off Route 73, behind an auto-glass distributor whose dumpsters overflowed with curved windshields wrapped in blue plastic. Because Enzo Boccella refused to pay Public Service Electric and Gas a dime more than necessary during July, the two industrial ceiling fans only pushed the damp river heat down onto the canvas. When Julian pulled his headgear over his ears for the third sparring round, sweat ran straight from his hairline into the petroleum jelly smeared across his brow ridge.</p>
              <p>“Hands up, college boy,” Enzo called from outside the chain-link, holding a yellow plastic kitchen timer in one fist and a spit bucket in the other. “You drop that right elbow again when you level-change, Tad’s gonna take your head home in a Wawa bag.”</p>
              <p>In reality, Julian was lazy during the first four minutes of any fight. He liked <span class="dotted-ref">the math of distance, the feints, the small geometry problems of foot placement and hip angles</span>. To actually drive his forehead into another man’s chin and grind him into the mat when both of them were exhausted required <span class="boxed-phrase">a mean streak Julian did not naturally possess. So he borrowed one.</span></p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'ophelia-play',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Full-Length Stage Play · ~11,250 Words',
            genre: 'Stage Play (Excerpt)',
            title: 'Ophelia Keeps Her Hands Dry',
            summary: 'A university dorm room in the present shares a single stage with John Everett Millais’s 1851 London studio and a tin bath filled with water. “He did the whole river first and he left a hole where she goes.” / “A hole.” / “A blank. In her shape.”',
            leftKey: 'Form',
            leftVal: 'STAGE PLAY',
            rightKey: 'Scene',
            rightVal: 'SCENE ONE',
            byline: 'By Hayden Park — Excerpt from “Ophelia Keeps Her Hands Dry: A Play”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · STAGE PLAY</span>
                <span>SETTING &amp; SCENE ONE</span>
              </div>

              <p class="stage-dir">SETTING: A double room in a first-year residence hall at an American university (August to December, the present) and a painter’s studio at 7 Gower Street, London (December 1851 to March 1852). The two rooms share one stage. The bath never leaves the stage. In the dorm scenes it stands unlit and nobody looks at it. The canvas on the easel faces upstage. The audience never sees the painting.</p>

              <p class="stage-dir">(IRIS shoves the mini-fridge into the corner by her desk. She sees the violin case.)</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>Oh, you play violin?</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>Not really.</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>That’s a violin.</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>That’s a case.</p>
              <p class="stage-dir">(Pause.)</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>Is there a violin in it?</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>Yeah.</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>Cool. I don’t play anything. I did piano till I was nine, and then my teacher moved to Texas and my mom took it personally.</p>
              <p class="stage-dir">(She drifts to JO’s desk and looks at the postcard.)</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>Who’s that?</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>Ophelia.</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>Right. Is she okay?</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>No.</p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span><i>(leaning in)</i> It’s pretty, though. Somebody painted that? Every one of those leaves?</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>It took him five months. That’s just the river. <span class="boxed-phrase">He did the whole river first and he left a hole where she goes.</span></p>
              <p class="dialogue-line"><span class="speaker-cue">IRIS</span>A hole.</p>
              <p class="dialogue-line"><span class="speaker-cue">JO</span>A blank. In her shape.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'last-bus-telegraph',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Play in Three Acts · ~14,800 Words',
            genre: 'Stage Play (Excerpt)',
            title: 'The Last Bus From Telegraph',
            summary: 'At a rain-slicked Telegraph Avenue bus shelter in Berkeley after midnight, student senator Caleb Hale and artist Felicity Chien confront each other moments after the senate votes to defund her installation “The Memory Wall.”',
            leftKey: 'Form',
            leftVal: 'THREE-ACT PLAY',
            rightKey: 'Scene',
            rightVal: 'ACT I, SCENE 1',
            byline: 'By Hayden Park — Excerpt from “The Last Bus From Telegraph: A Play in Three Acts”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · PLAY IN THREE ACTS</span>
                <span>ACT ONE · SCENE 1 (BERKELEY, CA)</span>
              </div>

              <p class="stage-dir">Late evening. A bus shelter of concrete, steel, and plexiglass on Telegraph Avenue near the UC Berkeley campus. Rain has just stopped, leaving the pavement gleaming under harsh streetlights. CALEB sits alone, tie loosened. Footsteps on wet concrete; FELICITY enters, hood up, and stops.</p>

              <p class="dialogue-line"><span class="speaker-cue">CALEB</span>The 6 line stopped running regular service an hour ago. Only the night owl now.</p>
              <p class="dialogue-line"><span class="speaker-cue">FELICITY</span>I know the schedule.</p>
              <p class="stage-dir">(Silence. CALEB puts his phone away.)</p>
              <p class="dialogue-line"><span class="speaker-cue">CALEB</span>How are you holding up?</p>
              <p class="dialogue-line"><span class="speaker-cue">FELICITY</span>You mean since the vote? Since my piece got defunded? Since three years of work disappeared because the ASUC decided art should be “ideologically neutral”?</p>
              <p class="dialogue-line"><span class="speaker-cue">CALEB</span>It wasn’t censorship. The committee had legitimate concerns about the installation’s impact on campus climate—</p>
              <p class="dialogue-line"><span class="speaker-cue">FELICITY</span>There it is.</p>
              <p class="dialogue-line"><span class="speaker-cue">CALEB</span>What?</p>
              <p class="dialogue-line"><span class="speaker-cue">FELICITY</span><span class="boxed-phrase">The lawyer voice.</span> You sound just like Reid when he’s explaining why something shitty is actually legal.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'falling-stars-of-steel',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Epic Narrative in Verse · ~7,450 Words',
            genre: 'Verse Narrative (Excerpt)',
            title: 'The Sky Was Full of Falling Stars of Steel',
            poemPreview: 'Sing, you who breathe free air, of the anger of Alistair, son of the quiet earth,<br/>Whose promising youth was fed to the iron-throated guns of the Somme...',
            leftKey: 'Form',
            leftVal: 'EPIC IN CANTOS',
            rightKey: 'Selection',
            rightVal: 'CANTO I',
            byline: 'By Hayden Park — Excerpt from Canto I of “The Sky Was Full of Falling Stars of Steel”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · EPIC NARRATIVE</span>
                <span>CANTO I · THE SOMME</span>
              </div>

              <div class="verse-block">
                <div class="verse-stanza">
                  <span class="verse-line">Sing, you who breathe free air, of the anger of Alistair, son of the quiet earth,</span>
                  <span class="verse-line">Whose promising youth was fed to the iron-throated guns of the Somme,</span>
                  <span class="verse-line">A rage that hurled thousands of souls down to the rat-haunted dark,</span>
                  <span class="verse-line">Making them carrion for the blasted fields of northern France,</span>
                  <span class="verse-line">And the will of the unseen generals, throned in their distant safety, was fulfilled—</span>
                  <span class="verse-line">Sing from the moment the great steel birds first flew, a terrible dawn,</span>
                  <span class="verse-line">And left the ranks of the Wessex men broken and screaming in the wire.</span>
                </div>
                <div class="verse-stanza">
                  <span class="verse-line">The black, shrieking messenger of the Krupp dynasty fell from a sky the colour of slate,</span>
                  <span class="verse-line">And the world, for Alistair, became a universe of churning soil and vaporized men.</span>
                  <span class="verse-line">He did not see young Thomas, who had shared his bread and his last thin cigarette,</span>
                  <span class="verse-line">Climb a ladder of red mist and vanish from the earth, leaving behind only a ringing in the air...</span>
                </div>
              </div>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'symphony-of-everything',
            metaLabel: 'SELECTED EXCERPT:',
            metaValue: 'Lyric Prose · ~2,000 Words',
            genre: 'Lyric Prose (Excerpt)',
            title: 'Symphony of Everything',
            summary: '“The week before I turned eight, I learned the name for the noise. Not the noise in my ears—that was just the sound of blood—but the noise in my head. A static that wasn’t a sound, but a feeling, a texture. Like rubbing velvet the wrong way in the dark.”',
            leftKey: 'Form',
            leftVal: 'LYRIC PROSE',
            rightKey: 'Motif',
            rightVal: 'BACH & STATIC',
            byline: 'By Hayden Park — Opening Excerpt from “Symphony of Everything”',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · LYRIC PROSE</span>
                <span>OPENING PASSAGE</span>
              </div>

              <p><span class="lead-caps">The week before</span> I turned eight, I learned the name for the noise.</p>
              <p>Not the noise in my ears—that was just the sound of blood—but the noise in my head. A static that wasn’t a sound, but a feeling, a texture. Like rubbing velvet the wrong way in the dark. A room full of televisions all on different channels, but with the volume off. Just the flicker. Just the relentless, strobing, silent chaos... I was told that the brains of children and adolescents with ADHD are, on average, three to four percent smaller than the brains of children who don’t have it. A fact I held onto. Not with sadness, but with a kind of secret pride. Something was different, quantifiably so. My brain was smaller, denser, maybe. <span class="dotted-ref">A small, dark star, instead of a gas giant.</span></p>
              <p>But the piano is different. So is the violin. An eighty-eight key universe, a four-stringed cosmos. My fingers find the notes, the patterns, the logic. The music is a structure, a scaffold I can climb. When I play a Bach Fugue, the world makes sense. There are multiple lines, a conversation between hands, but my brain, this supposedly deficit brain, can hold all of them at once. <span class="boxed-phrase">The televisions in the room all switch to the same channel.</span></p>
              <p>Writing is the same. Here, on this page. The words are notes, the sentences are phrases. The noise doesn’t stop, but it harmonizes. It becomes a kind of music itself, a strange, discordant symphony.</p>
              <div class="ellipsis-mark">[ . . . ]</div>
            `
          },
          {
            id: 'furrow-and-reed',
            metaLabel: 'COMPOSED IN:',
            metaValue: '2026 · Johns Hopkins University · Twine / Harlowe',
            genre: 'Interactive Fiction (Excerpt)',
            title: 'The Furrow and the Reed (Interactive Manuscript Narrative)',
            summary: 'Digital literature built in Twine placing the reader at a scribe’s plaster bench in 50 BCE Judea and 331 CE Caesarea—where every copyist’s choice alters which textual witness survives.',
            leftKey: 'Medium',
            leftVal: 'TWINE / CODE',
            rightKey: 'Role',
            rightVal: 'NARRATIVE CODE',
            byline: 'Interactive Digital Literature — Johns Hopkins University (Sheridan Libraries & Visual Resources Collection)',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED EXCERPT · INTERACTIVE DIGITAL LITERATURE</span>
                <span>TWINE / HARLOWE ARCHIVE</span>
              </div>

              <p><span class="lead-caps">Rain has fallen</span> in the hills around Hebron since the third watch of the night, though no drop has reached the salt flats below Jericho. Only the brown spate in the wadi tells of it, carrying torn tamarisk branches and dead locusts down to the bitter water.</p>
              <p>In the upper room, Shimon ben Zakkai scrapes a dried drop of gum from the lip of his bronze inkwell with his thumbnail. Between them lies Shimon’s three-toothed bronze ruling wheel. Its middle tooth was chipped ten years back on a lime pebble embedded in an En-Gedi goatskin, so that every third horizontal line it scores across a sheet leaves a faint double track in the grain.</p>
              <p>Shimon tests the point of his sea-reed pen against his calloused thumb. <span class="boxed-phrase">“A scroll written in haste for the cisterns rots twice,”</span> he says. “Once from the damp, and once from the hand that hurried it.”</p>
              <div class="ellipsis-mark">[ . . . ]</div>

              <div class="editorial-quote">
                <span class="quote-rubric">AUTHOR’S NOTE ON DIGITAL LITERATURE (THE MALAHAT REVIEW):</span>
                <p>“If a story would work better as an interactive website than a static page, I should be able to build it that way... The way you navigate becomes part of the story. I like the idea of the reader having to make choices, of the text responding to them. It makes reading feel more like music in some ways, where the interpretation matters.”</p>
              </div>
            `
          }
        ]
      },
      {
        id: 'research',
        label: 'Research',
        sunkenTitle: 'Research',
        roman: 'SEC. IV',
        tabTop: 17,
        photo: 'photo5',
        photoPos: '60% 50%',
        headerLeft: 'COMPUTATION, MEMORY',
        conj: 'and',
        headerRight: 'LITERARY VOICE',
        deboss: 'Research',
        colophon: 'Computational poetics, autobiographical memory, and revision',
        entries: [
          {
            id: 'who-gets-to-explain-the-silence',
            metaLabel: 'RESEARCH PAPER:',
            metaValue: 'December 2026 · Contemporary Fiction',
            genre: 'Literary Criticism',
            title: 'Who Gets to Explain the Silence? <br/><i>Interpretive Initiative in Sally Rooney and Tony Tulathimutte</i>',
            summary: 'A study of how characters in contemporary fiction explain the meaning of a statement or silence, and what remains unresolved when their explanations diverge. Email Hayden Park to request the full manuscript.',
            leftKey: 'Form',
            leftVal: 'RESEARCH PAPER',
            rightKey: 'Status',
            rightVal: 'MANUSCRIPT',
            byline: 'By Hayden Park — Johns Hopkins University, December 2026',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>RESEARCH PAPER · LITERARY CRITICISM</span>
              </div>

              <p><span class="lead-caps">When a fictional character</span> explains what a conversation meant, the reader may still have reason to doubt that explanation. This paper develops the concept of <i>interpretive initiative</i>: the act of proposing what a statement or silence means and what follows from it.</p>

              <p>Through close readings of Sally Rooney’s <i>Normal People</i> and <i>Beautiful World, Where Are You</i>, and Tony Tulathimutte’s “The Feminist,” the paper examines how first exchanges, later accounts of those exchanges, and private assessments available only to the reader can come apart. It considers subtext in the discrepancy between an explicit account of what happened and the desires or alternative interpretations that account leaves unspoken.</p>

              <div class="section-ornament">§</div>

              <h3>Request the Paper</h3>
              <p>The full manuscript is available on request. To request a copy, please email Hayden Park at <a class="inline-link" href="mailto:hpark119@jh.edu?subject=Paper%20request%3A%20Who%20Gets%20to%20Explain%20the%20Silence%3F">hpark119@jh.edu</a>.</p>
            `
          },
          {
            id: 'ame',
            metaLabel: 'RESEARCH PROJECT:',
            metaValue: 'December 2026 · Computational Poetics',
            genre: 'System Design',
            title: '<i>âme</i>: Simulating Literary Consciousness through Memory and Revision',
            summary: 'A local writing studio that builds an author from dated memories, recalls them by association, and revises each draft through readers who cannot see one another’s reasoning. On what a literary voice is made of, and why a paragraph of style adjectives cannot supply one.',
            leftKey: 'Form',
            leftVal: 'RESEARCH & SOFTWARE',
            rightKey: 'Project',
            rightVal: 'ÂME',
            byline: 'By Hayden Park — Johns Hopkins University, December 2026',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>PROJECT OVERVIEW · SYSTEM DESIGN</span>
              </div>

              <p><span class="lead-caps">Poems written by language models</span> tend to share a set of habits: adjectives in pairs, negative parallelisms, cold radiators and chipped mugs, and a closing line that explains what the poem has already shown. <i>âme</i> (French for <i>soul</i>) begins from the premise that these habits come from the way the text is composed. A model given a paragraph of stylistic instructions writes from left to right in a single pass, with no past to draw on and no estranged second reading.</p>
              <p>A living writer’s voice accumulates over decades of events, books, avoidances, and physical habit, and it is then cut into shape by revision. <i>âme</i> models both halves of that process. The guiding image is the terracotta army at Xi’an, whose faces differ because each was modeled as an individual.</p>

              <h3>Why I Built It</h3>
              <p>Writers already have tools such as Sudowrite, which can describe, expand, and rewrite a passage on request. I wanted to build something better for the writer who is stuck. Tools of that kind work mostly by adding: more description, more sentences, more options. <i>âme</i> spends its effort before and after the sentence, on what the writer remembers and on what the draft can lose.</p>
              <p>The push I have in mind is the one a good reader gives. It might be a question about a room you had forgotten, a link between two years of your life, or a cold reading that finds the line where the poem ended. Because the archive is built from the author’s own answers, the material that comes back <span class="dotted-ref">already belongs to them</span>. My goal is help that feels organic to the person using it, and that sends them back to their own page with something to say.</p>

              <div class="editorial-quote">
                <span class="quote-rubric">A NOTE ON MY OWN WRITING:</span>
                <p>I do not use AI to write my poetry, fiction, or essays. Everything collected in this portfolio is my own work. <i>âme</i> is a research project, and the drafts it generates in testing are experiments that I keep separate from my writing.</p>
              </div>

              <div class="section-ornament">§</div>

              <h3>I. The Archive</h3>
              <p>Every author in <i>âme</i> starts empty. The studio asks 130 short, plain questions across six chapters: present life and background, speech habits, drafting and revision, reading, unresolved events, and the senses. The answers are stored as dated records in five streams: personal history, reading and research, emotional history, sensory experience, and finished work. Where a life has gaps, a seeded simulator can propose a schedule of episodes between the known points.</p>
              <p>The design borrows from research on memory. Records sit at different levels of specificity, from whole periods of a life down to single sensory events, after Conway and Pleydell-Pearce’s self-memory system. A later record can revise an earlier one while <span class="dotted-ref">both accounts survive side by side</span>, an analogue of reconsolidation. Some memories carry a measure of avoidance along with the sensory cue that brings them back uninvited. Reading is recorded by the structural move a writer took from a book, following Harold Bloom’s account of influence.</p>

              <h3>II. Associative Recall</h3>
              <p>Given a brief, <i>âme</i> scores each memory available at that point in the author’s life on six features:</p>
              <div class="editorial-quote">
                <span class="quote-rubric">RETRIEVAL WEIGHTS:</span>
                <p>Shared language with the brief, +0.30<br/>Shared relational structure, +0.25<br/>Shared senses, +0.15<br/>Unfinished concerns, +0.15<br/>Ease of access, +0.15<br/>Recent literal reuse, −0.25</p>
              </div>
              <p>The second feature follows Dedre Gentner’s structure-mapping theory of analogy, so two events can be linked by the relations inside them even when they share few nouns. Memories are then sampled from a softmax distribution at a temperature of 0.18. The strongest association usually surfaces, and a less obvious one sometimes does. The penalty on reuse keeps the author from returning to the same anecdote in every poem.</p>

              <h3>III. The Biographical Firewall</h3>
              <p>A model that has been handed a biography tends to recite it, and hometowns, schools, and childhood lessons turn up in every draft. With the biography removed, the poems go slack and describe traffic. <i>âme</i> places a firewall between the archive and the page. Unless the piece is explicitly memoir, proper nouns and overused hobbies from the archive are blocked, and what passes through is <span class="boxed-phrase">the emotional pressure behind the memory</span>. A separate module measures sentence lengths and function words in the author’s own entries, drawing on James Pennebaker’s work on pronouns and style.</p>

              <h3>IV. Seven Passes</h3>
              <p>Composition is divided among seven passes separated by five context boundaries, so that a later reader never inherits an earlier one’s justifications.</p>
              <p><b>Passes 1–3</b> read the commission, collect concrete scraps, and hold competing interpretations open before any verse is written.</p>
              <p><b>Pass 4</b> writes the first draft.</p>
              <p><b>Pass 5</b> is a cold reading. The critic receives the manuscript with no biography attached, alongside a rule-based audit for the constructions catalogued at tropes.fyi, stock props, staged vulnerability, and endings that explain themselves. The audit also checks for patterns associated with AI-text detectors.</p>
              <p><b>Pass 6</b> produces rival revisions in parallel, then repairs whatever the audit still flags.</p>
              <p><b>Pass 7</b> shuffles the anonymized drafts and chooses among them blind. Craft preferences that hold up are kept for the author’s later work.</p>
              <p>The arrangement follows Bereiter and Scardamalia’s distinction between <i>knowledge-telling</i>, in which a novice writes down what comes to mind until it runs out, and <i>knowledge-transforming</i>, in which trouble on the page changes what the writer thinks.</p>

              <h3>V. Laws of the Cut</h3>
              <p>Five editing rules govern revision. Stop on the dramatic turn. Delete signposts such as “instead of” once the scene has made the contrast. Check that every physical detail is possible from where the speaker stands. Prefer the words a person would say aloud. Break lines on the breath.</p>

              <div class="section-ornament">§</div>

              <h3>The Software</h3>
              <p><i>âme</i> runs locally as a Python and SQLite workbench with a browser studio for the interview, the archive, and the finished manuscripts. This page describes the design of the system and reports no evaluation results.</p>

              <h3>Selected Sources</h3>
              <p>C. Bereiter and M. Scardamalia, <i>The Psychology of Written Composition</i> (1987).<br/>
              H. Bloom, <i>The Anxiety of Influence</i> (1973).<br/>
              M. A. Conway and C. W. Pleydell-Pearce, “The Construction of Autobiographical Memories in the Self-Memory System,” <i>Psychological Review</i> 107 (2000).<br/>
              D. Gentner, “Structure-Mapping: A Theoretical Framework for Analogy,” <i>Cognitive Science</i> 7 (1983).<br/>
              K. Nader, G. E. Schafe, and J. E. Le Doux, “Fear Memories Require Protein Synthesis in the Amygdala for Reconsolidation after Retrieval,” <i>Nature</i> 406 (2000).<br/>
              J. W. Pennebaker, <i>The Secret Life of Pronouns</i> (2011).<br/>
              J. M. G. Williams et al., “Autobiographical Memory Specificity and Emotional Disorder,” <i>Psychological Bulletin</i> 133 (2007).</p>
            `
          }
        ]
      },
      {
        id: 'vitae',
        label: 'Vitae',
        sunkenTitle: 'Vitae',
        roman: 'SEC. V',
        tabTop: 34,
        photo: 'photo3',
        headerLeft: 'PRIZES, BIBLIOGRAPHY',
        conj: 'and',
        headerRight: 'TRAINING',
        deboss: 'Vitae',
        colophon: 'Honors, literary publications, academic study, and classical music',
        entries: [
          {
            id: 'vitae-honors',
            metaLabel: 'RECOGNITION:',
            metaValue: '2025 – 2026 · National & International Literary Prizes',
            genre: 'Honors & Distinctions',
            title: 'Literary Prizes & National Awards',
            summary: 'Winner of The Malahat Review’s Constance Rooke Creative Nonfiction Prize (youngest winner in prize history), Winner of the Terrain.org 16th Annual Contest in Poetry, National YoungArts Winner with Distinction in Fiction & Winner in Nonfiction, Pushcart Prize Nominee, and Scholastic National Medalist.',
            leftKey: 'Record',
            leftVal: 'HONORS & PRIZES',
            rightKey: 'Sheet',
            rightVal: 'OPEN SUMMARY',
            byline: 'Hayden Park — Literary Honors & National Recognition',
            bodyHtml: `
              <h3>Major Literary Prizes &amp; Fellowships</h3>
              <p class="cv-item"><span class="cv-year">2025–26</span> <b>Winner, Constance Rooke Creative Nonfiction Prize</b> — <i>The Malahat Review</i> (Issue #234, Spring 2026), for “The First Law of Adoptee Physics,” selected by judge Siavash Saadlou. Youngest winner in the history of the prize.</p>
              <p class="cv-item"><span class="cv-year">2026</span> <b>Winner, 16th Annual Contest in Poetry</b> — <i>Terrain.org</i>, for “because the world didn’t end,” “Affidavit for the Floodplain,” and “Where the Reservoir Gave Us Its Last Three Coins,” selected by judge Blas Falconer.</p>
              <p class="cv-item"><span class="cv-year">2026</span> <b>National YoungArts Winner with Distinction in Writing (Fiction)</b> — YoungArts Foundation; invited reader and featured artist at 2026 National YoungArts Week.</p>
              <p class="cv-item"><span class="cv-year">2025–26</span> <b>National YoungArts Winner in Writing (Nonfiction)</b> — YoungArts Foundation.</p>
              <p class="cv-item"><span class="cv-year">2025–26</span> <b>Pushcart Prize Nominee</b> — Nominated for excellence in literary journal publication.</p>
              <p class="cv-item"><span class="cv-year">2025</span> <b>National Medalist</b> — Scholastic Art &amp; Writing Awards.</p>
            `
          },
          {
            id: 'vitae-publications',
            metaLabel: 'BIBLIOGRAPHY:',
            metaValue: 'Journals, Anthologies & Recorded Readings',
            genre: 'Selected Publications',
            title: 'Selected Publications & Readings',
            summary: 'Prose and poetry in The Malahat Review, Terrain.org, Zone 3, North American Review, The Shore Poetry, Moon City Review, Slippery Elm, Yīn Literary, and REDAMANCY Magazine.',
            leftKey: 'Bibliography',
            leftVal: 'PRINT & DIGITAL',
            rightKey: 'Sheet',
            rightVal: 'VIEW CREDITS',
            byline: 'Hayden Park — Selected Bibliography & Readings',
            bodyHtml: `
              <h3>Selected Periodicals &amp; Anthologies</h3>
              <p class="cv-item"><b>Creative Nonfiction:</b> <i>The Malahat Review</i> (“The First Law of Adoptee Physics,” Issue #234, Winner of the 2025 Constance Rooke Creative Nonfiction Prize).</p>
              <p class="cv-item"><b>Poetry:</b> <i>Terrain.org</i> (Three Poems, Contest Winner) · <i>Zone 3</i> (“Saw-Whet,” Vol. 40, Issue 1) · <i>North American Review</i> · <i>The Shore Poetry</i> (“Last Photograph of God”) · <i>Moon City Review</i> · <i>Slippery Elm</i> (Contest Issue 2025) · <i>Yīn Literary</i> (“I promise the sky a body back”) · <i>REDAMANCY Magazine</i> · Anthologies from One Page Poetry and TulipTree Publishing.</p>
              <h3>Interviews &amp; Featured Readings</h3>
              <p class="cv-item"><span class="cv-year">2026</span> <b>Featured Fiction Reading</b> — 2026 National YoungArts Week, reading from “The Unplayed Second Part” with visual work “Half-Assembly” (<a class="inline-link" href="https://www.youtube.com/watch?v=8yY7K0AmC5w" target="_blank" rel="noopener noreferrer">YouTube archive ↗</a>).</p>
              <p class="cv-item"><span class="cv-year">2026</span> <b>Featured Author Interview</b> — “Identity as Contradiction: Tori Gosse interviews Hayden Park,” <i>The Malahat Review</i> (<a class="inline-link" href="https://www.malahatreview.ca/interviews/park_interview2.html" target="_blank" rel="noopener noreferrer">Read online ↗</a>).</p>
            `
          },
          {
            id: 'vitae-education-music',
            metaLabel: 'CURRICULUM VITAE:',
            metaValue: 'Education, Classical Music, Screen & Stage',
            genre: 'Complete Summary',
            title: 'Education, Classical Music & Multidisciplinary Practice',
            summary: 'Undergraduate study in literature, creative writing, and music at Johns Hopkins University; classical piano and violin performance; screenwriting, stage plays, high school film directing; and interactive digital literature.',
            leftKey: 'Updated',
            leftVal: 'AUTUMN 2026',
            rightKey: 'Sheet',
            rightVal: 'FULL VITAE',
            byline: 'Hayden Park — Academic, Musical & Multidisciplinary Summary',
            bodyHtml: `
              <h3>Education &amp; Literary Training</h3>
              <p class="cv-item"><b>Johns Hopkins University</b> — Baltimore, MD. Pursuing literature, creative writing, and music; digital narrative architecture and manuscript studies utilizing Sheridan Libraries &amp; the Visual Resources Collection.</p>
              <p class="cv-item"><b>Pacific Academy Irvine</b> — Irvine, CA.</p>
              <p class="cv-item"><b>Creative Writing Mentorship</b> — Iowa literary workshop training in lyric nonfiction and revision.</p>

              <h3>Screenwriting, Stage Plays &amp; Film</h3>
              <p class="cv-item"><b>Dramatic Writing &amp; Direction:</b> While poetry and fiction are her two primary genres, she has written full-length stage plays (including <i>Ophelia Keeps Her Hands Dry</i> and <i>The Last Bus From Telegraph</i>) and original screenplays, and directed a film in high school.</p>

              <h3>Classical Music &amp; Ensemble Performance</h3>
              <p class="cv-item"><b>Piano (since age five) &amp; Violin (since age six):</b> Classically trained soloist, chamber musician, and regular orchestral violinist; repertoire spanning Chopin, Liszt, and Sibelius directly informs her formal approach to pacing, silence, and dissonance on the page.</p>

              <h3>Digital Literature, Coding &amp; Visual Art</h3>
              <p class="cv-item"><b>Interactive Narrative &amp; Web Design:</b> Twine (Harlowe), HTML/CSS, and branching digital fiction (<i>The Furrow and the Reed</i>).</p>
              <p class="cv-item"><b>Visual Art &amp; Photography:</b> Film/digital photography and mixed-media accompaniment (including <i>“Half-Assembly,”</i> exhibited in the 2026 National YoungArts Week reading showcase).</p>

              <div class="source-dispatch">
                <span class="source-dispatch-label">Direct correspondence: <a class="inline-link" href="mailto:hpark119@jh.edu">hpark119@jh.edu</a> · +1 (949) 568-8240</span>
                <a class="source-dispatch-link" href="https://www.linkedin.com/in/haydenrpark/" target="_blank" rel="noopener noreferrer">LINKEDIN.COM/IN/HAYDENRPARK ↗</a>
              </div>
            `
          }
        ]
      },
      {
        id: 'about',
        label: 'About',
        sunkenTitle: 'About',
        roman: 'SEC. VI',
        tabTop: 12,
        photo: 'headshot',
        headerLeft: 'BIOGRAPHY, INTERVIEW',
        conj: 'and',
        headerRight: 'BACKGROUND',
        deboss: 'Hayden Park',
        colophon: 'Southern California · Baltimore, Maryland',
        isAbout: true,
        entries: [
          {
            id: 'about-interview',
            metaLabel: 'IN CONVERSATION:',
            metaValue: 'The Malahat Review · Interviewed by Tori Gosse',
            genre: 'Featured Interview',
            title: '“Identity as Contradiction” — Quotes from The Malahat Review',
            summary: '“When I write, I hear rhythm before I see sentences... There’s something fierce about being a beloved forgery. The love that built me wasn’t guaranteed by genetics. It was chosen, every day, on purpose. The wound that makes the music possible isn’t only a wound. It’s also the opening that lets the sound escape.”',
            leftKey: 'Feature',
            leftVal: 'MALAHAT REVIEW',
            rightKey: 'Read',
            rightVal: 'SELECTED QUOTES',
            byline: 'Excerpts from “Identity as Contradiction: Tori Gosse interviews Hayden Park” — The Malahat Review',
            bodyHtml: `
              <div class="excerpt-banner">
                <span>SELECTED QUOTES · AUTHOR INTERVIEW</span>
                <a class="inline-link" href="https://www.malahatreview.ca/interviews/park_interview2.html" target="_blank" rel="noopener noreferrer">READ COMPLETE INTERVIEW ↗</a>
              </div>

              <div class="editorial-quote">
                <span class="quote-rubric">ON HEARING RHYTHM BEFORE SENTENCES:</span>
                <p>“I started playing piano at five and violin at six, so by the time I was old enough to think about thinking, music was already the language I was doing it in. When I write, I hear rhythm before I see sentences... Chopin knew how to use silence. He knew that a pause or a held note can do more work than adding more notes ever could. I try to do that with white space and sentence breaks.”</p>
              </div>

              <div class="editorial-quote">
                <span class="quote-rubric">ON AGE, PROXIMITY, AND PAYING ATTENTION:</span>
                <p>“The thing about being young is that I’m not looking back at this from a safe distance. I’m in it... The pressure mostly comes from people assuming young writers can’t handle serious material. But I’ve been navigating this contradiction my whole life. <span class="boxed-phrase">The depth isn’t about age. It’s about how long you’ve been paying attention to something.</span>”</p>
              </div>

              <div class="editorial-quote">
                <span class="quote-rubric">ON WORKING ACROSS WRITING, MUSIC, AND CODE:</span>
                <p>“I play piano and violin, I write fiction and nonfiction and poetry and plays, I code, I make visual art. People see that list and assume I’m just dabbling in everything, but it all comes from the same place. I don’t want medium to limit what I can express. If a story would work better as an interactive website than a static page, I should be able to build it that way.”</p>
              </div>

              <div class="editorial-quote">
                <span class="quote-rubric">ON CHOSEN LOVE &amp; THE SOUND ESCAPING:</span>
                <p>“There’s something fierce about being a beloved forgery. The love that built me wasn’t guaranteed by genetics. It was chosen, every day, on purpose. <span class="dotted-ref">The wound that makes the music possible isn’t only a wound. It’s also the opening that lets the sound escape.</span>”</p>
              </div>

              <div class="source-dispatch">
                <span class="source-dispatch-label">Full interview by Tori Gosse at <i>The Malahat Review</i>.</span>
                <a class="source-dispatch-link" href="https://www.malahatreview.ca/interviews/park_interview2.html" target="_blank" rel="noopener noreferrer">READ AT THE MALAHAT REVIEW ↗</a>
              </div>
            `
          }
        ]
      },
      {
        id: 'contact',
        label: 'Contact',
        sunkenTitle: 'Contact',
        roman: 'SEC. VII',
        tabTop: 26,
        photo: 'photo2',
        photoPos: '20% 78%',
        headerLeft: 'DIRECT INQUIRIES',
        conj: 'and',
        headerRight: 'CORRESPONDENCE',
        deboss: 'Contact',
        colophon: 'Johns Hopkins University · Baltimore, MD & Southern California',
        isContact: true,
        entries: []
      }
    ];

    /* ==========================================================================
       3. INTERACTION & SMOOTH ZERO-BOUNCE GLIDE
       ========================================================================== */
    const rackEl = document.getElementById('folder-rack');
    const homeStageEl = document.getElementById('home-stage');
    const deskStageEl = document.getElementById('desk-stage');
    const bgPhotoEl = document.getElementById('sunlit-bg-photo');
    const deskScrollEl = document.getElementById('desk-scroll');
    const navSectionsEl = document.getElementById('nav-sections');
    const cardListEl = document.getElementById('card-list');
    const readerStageEl = document.getElementById('reader-stage');
    const readerScrollEl = document.getElementById('reader-scroll');
    const readerSheetEl = document.getElementById('reader-sheet');
    const readerDimEl = document.getElementById('reader-dim');
    const homeBtn = document.getElementById('btn-home');

    const state = { view: 'home', folderId: null };

    function syncHeight() {
      if (window.innerHeight > 320) {
        appEl.style.height = window.innerHeight + 'px';
      }
    }
    syncHeight();
    window.addEventListener('resize', syncHeight);

    const REST = FOLDERS.map(() => 1);
    const glides = FOLDERS.map((_, i) => ({ pos: REST[i], target: REST[i], el: null }));
    let rafId = null;

    function renderFolders() {
      const spineHtml = `
        <div class="cover-spine cardstock-stock">
          <div class="spine-top-meta">
            <span>PORTFOLIO</span>
            <span>2026</span>
          </div>
          <div class="spine-name-wrap">
            <h1 class="spine-name">Hayden Park</h1>
          </div>
          <div class="spine-colophon">
            <div class="spine-vertical-detail">SELECTED WRITING &amp; ARCHIVE</div>
            <div class="spine-bottom-stamp">SOUTHERN CA<br/>BALTIMORE, MD</div>
          </div>
        </div>
      `;

      const colsHtml = FOLDERS.map((f, i) => `
        <div
          class="folder-col"
          id="fcol-${f.id}"
          tabindex="0"
          role="button"
          aria-label="Open ${f.label}"
          style="--w:${REST[i]};"
        >
          <div class="folder-divider cardstock-stock">
            <div class="folder-tab" style="top:${f.tabTop}%;">
              <span class="folder-tab-text">${f.label.toUpperCase()}</span>
            </div>
            <span class="divider-foot-code">${f.roman}</span>
          </div>
          <div class="folder-interior">
            <img src="${media(f.photo)}" alt="${f.label}" ${f.photoPos ? `style="object-position:${f.photoPos};"` : ''} />
            <span class="folder-sunken-header" aria-hidden="true">${f.sunkenTitle}</span>
          </div>
        </div>
      `).join('');

      rackEl.innerHTML = spineHtml + colsHtml;

      FOLDERS.forEach((f, idx) => {
        const el = document.getElementById(`fcol-${f.id}`);
        glides[idx].el = el;

        el.addEventListener('pointerenter', (e) => {
          if (window.innerWidth <= 680 || state.view !== 'home') return;
          setHover(idx);
          if (e.pointerType !== 'touch') audio.glide(0.03);
        });

        el.addEventListener('click', () => {
          audio.init();
          openFolder(f.id);
        });

        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            audio.init();
            openFolder(f.id);
          }
        });
      });

      rackEl.addEventListener('pointerleave', () => setHover(-1));
    }

    function setHover(idx) {
      FOLDERS.forEach((_, i) => {
        glides[i].target = idx === -1 ? REST[i] : (i === idx ? 1.55 : 0.86);
      });
      if (rafId === null) rafId = requestAnimationFrame(stepGlide);
    }

    function stepGlide() {
      let done = true;
      for (let i = 0; i < glides.length; i++) {
        const g = glides[i];
        const d = g.target - g.pos;
        if (Math.abs(d) > 0.001) {
          g.pos += d * 0.14;
          done = false;
        } else {
          g.pos = g.target;
        }
        if (g.el) g.el.style.setProperty('--w', g.pos.toFixed(4));
      }
      rafId = done ? null : requestAnimationFrame(stepGlide);
    }

    function renderNav() {
      navSectionsEl.innerHTML = FOLDERS.map((f) => `
        <button
          type="button"
          class="text-action ${f.id === state.folderId ? 'current' : ''}"
          data-fid="${f.id}"
        >${f.label.toUpperCase()}</button>
      `).join('');

      navSectionsEl.querySelectorAll('[data-fid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-fid');
          if (id && id !== state.folderId) openFolder(id);
        });
      });
    }

    function renderEntryCardsHtml(entries, baseDelay = 55) {
      return entries.map((entry, i) => `
        <article
          class="card entry-card"
          data-eid="${entry.id}"
          tabindex="0"
          role="button"
          style="--delay:${baseDelay + i * 42}ms;"
        >
          <div class="card-meta-top">
            <div class="meta-stack">
              <span class="meta-label-mono">${entry.metaLabel}</span>
              <span class="meta-mono">${entry.metaValue}</span>
            </div>
            <span class="meta-italic-genre">${entry.genre}</span>
          </div>

          <div class="entry-center">
            <h3 class="entry-title">${entry.title}</h3>
            ${entry.poemPreview
              ? `<p class="card-poem-preview">${entry.poemPreview}</p>`
              : `<p class="entry-summary">${entry.summary}</p>`}
          </div>

          <div class="card-meta-bottom">
            <div class="script-pair">
              <span class="script-label">${entry.leftKey}</span>
              <span class="condensed-header">${entry.leftVal}</span>
            </div>
            <div class="script-pair">
              <span class="script-label">${entry.rightKey}</span>
              <span class="condensed-header">${entry.rightVal}</span>
            </div>
          </div>
        </article>
      `).join('');
    }

    function bindEntryCardEvents(folder) {
      cardListEl.querySelectorAll('.entry-card').forEach((el) => {
        const eid = el.getAttribute('data-eid');
        el.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'touch') audio.pencil(0.13, 0.032);
        });
        el.addEventListener('click', (e) => {
          if (e.target.closest('a')) return;
          audio.init();
          openEntry(folder.id, eid);
        });
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            audio.init();
            openEntry(folder.id, eid);
          }
        });
      });
    }

    function renderCards(folder) {
      const bg = media(folder.isAbout ? 'photo2' : folder.photo);
      bgPhotoEl.style.backgroundImage = bg ? `url("${bg}")` : 'none';

      const topCard = `
        <article class="card title-card" style="--delay:0ms;">
          <div class="condensed-header">
            ${folder.headerLeft} <span class="conj">${folder.conj}</span> ${folder.headerRight}
          </div>
          <h2 class="debossed">${folder.deboss}</h2>
          <div class="card-colophon-rule">— ${folder.colophon} —</div>
        </article>
      `;

      if (folder.isContact) {
        cardListEl.innerHTML = topCard + `
          <article class="card contact-sheet-card" style="--delay:50ms;">
            <div class="card-meta-top">
              <div class="meta-stack">
                <span class="meta-label-mono">DIRECT CORRESPONDENCE:</span>
                <span class="meta-mono">Electronic Mail, Telephone &amp; Professional Profile</span>
              </div>
              <div class="seal-circle" aria-hidden="true">
                <span class="seal-word">Park</span>
              </div>
            </div>

            <div class="signature-center">
              <p class="signature-name">Hayden Park</p>
            </div>

            <div class="contact-ledger">
              <div class="contact-row">
                <span class="script-label">Email</span>
                <a href="mailto:hpark119@jh.edu" class="contact-mono inline-link">hpark119@jh.edu</a>
              </div>
              <div class="contact-row">
                <span class="script-label">Telephone</span>
                <a href="tel:+19495688240" class="contact-mono inline-link">+1 (949) 568-8240</a>
              </div>
              <div class="contact-row">
                <span class="script-label">LinkedIn</span>
                <a href="https://www.linkedin.com/in/haydenrpark/" target="_blank" rel="noopener noreferrer" class="contact-mono inline-link">linkedin.com/in/haydenrpark</a>
              </div>
            </div>

            <p class="contact-foot-note">For literary, dramatic, or editorial inquiries, rights requests, readings, and musical collaborations, please reach out directly via email or telephone.</p>
          </article>
        `;
        return;
      }

      if (folder.isAbout) {
        const aboutCards = `
          <article class="card about-card" style="--delay:50ms;">
            <img class="about-photo" src="${media('headshot')}" alt="Hayden Park" />
            <div class="about-prose">
              <div class="meta-stack" style="margin-bottom:12px;">
                <span class="meta-label-mono">BIOGRAPHICAL NOTE:</span>
                <span class="meta-mono">Writer &amp; Musician · Johns Hopkins University</span>
              </div>
              <p>Hayden Park is a writer and classical musician from Southern California studying literature, creative writing, and music at Johns Hopkins University. Poetry and fiction are her two favorite genres, though she has also written screenplays and stage plays, and directed a film in high school.</p>
              <p>She is the youngest-ever winner of <i>The Malahat Review</i>’s Constance Rooke Creative Nonfiction Prize, winner of the <i>Terrain.org</i> 16th Annual Contest in Poetry, a Pushcart Prize nominee, a National YoungArts Winner with Distinction in Fiction and Winner in Nonfiction, and a Scholastic National Medalist. Her work appears in <i>The Malahat Review</i>, <i>Terrain.org</i>, <i>Zone 3</i>, <i>North American Review</i>, <i>The Shore</i>, <i>Moon City Review</i>, <i>Slippery Elm</i>, and <i>Yīn Literary</i>. Trained on piano and violin since childhood, she performs regularly with orchestral and chamber ensembles.</p>
            </div>
          </article>

          <article class="card calling-card" style="--delay:98ms;">
            <div class="card-meta-top">
              <div class="meta-stack">
                <span class="meta-label-mono">WRITING BETWEEN:</span>
                <span class="meta-mono">Southern California &amp; Baltimore, MD</span>
              </div>
              <div class="seal-circle" aria-hidden="true">
                <span class="seal-word">Park</span>
              </div>
            </div>

            <div class="signature-center">
              <p class="signature-name">Hayden Park</p>
            </div>

            <div class="card-meta-bottom">
              <div class="script-pair">
                <span class="script-label">Email</span>
                <a href="mailto:hpark119@jh.edu" class="condensed-header inline-link">HPARK119@JH.EDU</a>
              </div>
              <div class="script-pair">
                <span class="script-label">Phone</span>
                <a href="tel:+19495688240" class="condensed-header inline-link">+1 (949) 568-8240</a>
              </div>
              <div class="script-pair">
                <span class="script-label">LinkedIn</span>
                <a
                  href="https://www.linkedin.com/in/haydenrpark/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="condensed-header inline-link"
                >LINKEDIN.COM/IN/HAYDENRPARK</a>
              </div>
            </div>
          </article>
        `;

        cardListEl.innerHTML = topCard + aboutCards + renderEntryCardsHtml(folder.entries, 146);
        bindEntryCardEvents(folder);
        return;
      }

      const noteBanner = folder.noteHtml
        ? `<article class="card note-card" style="--delay:40ms;">${folder.noteHtml}</article>`
        : '';

      cardListEl.innerHTML = topCard + noteBanner + renderEntryCardsHtml(folder.entries, folder.noteHtml ? 82 : 55);
      bindEntryCardEvents(folder);
    }

    function openFolder(id) {
      const f = FOLDERS.find((x) => x.id === id);
      if (!f) return;
      state.view = 'folder';
      state.folderId = f.id;
      appEl.setAttribute('data-view', 'folder');
      homeStageEl.setAttribute('aria-hidden', 'true');
      deskStageEl.setAttribute('aria-hidden', 'false');
      readerStageEl.setAttribute('aria-hidden', 'true');
      renderNav();
      renderCards(f);
      deskScrollEl.scrollTop = 0;
      audio.openSheet();
    }

    function openEntry(fid, eid) {
      const f = FOLDERS.find((x) => x.id === fid);
      const entry = f?.entries.find((x) => x.id === eid);
      if (!f || !entry) return;

      state.view = 'reader';
      appEl.setAttribute('data-view', 'reader');
      readerStageEl.setAttribute('aria-hidden', 'false');

      readerSheetEl.innerHTML = `
        <div class="reader-top-nav">
          <button type="button" id="reader-back" class="text-action">← BACK TO ${f.label.toUpperCase()}</button>
          <span>${f.label.toUpperCase()}</span>
        </div>
        <h1 class="reader-title">${entry.title}</h1>
        <p class="reader-byline">${entry.byline}</p>
        <div class="reader-prose">${entry.bodyHtml}</div>
      `;

      readerScrollEl.scrollTop = 0;
      document.getElementById('reader-back')?.addEventListener('click', closeReader);
      audio.openSheet();
    }

    function closeReader() {
      if (state.view !== 'reader') return;
      state.view = 'folder';
      appEl.setAttribute('data-view', 'folder');
      readerStageEl.setAttribute('aria-hidden', 'true');
      audio.glide(0.036);
    }

    function goHome() {
      state.view = 'home';
      state.folderId = null;
      appEl.setAttribute('data-view', 'home');
      homeStageEl.setAttribute('aria-hidden', 'false');
      deskStageEl.setAttribute('aria-hidden', 'true');
      readerStageEl.setAttribute('aria-hidden', 'true');
      audio.glide(0.038);
    }

    homeBtn.addEventListener('click', () => {
      audio.init();
      goHome();
    });

    deskStageEl.addEventListener('click', (e) => {
      if (e.target === deskScrollEl) goHome();
    });

    readerDimEl.addEventListener('click', closeReader);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.view === 'reader') closeReader();
        else if (state.view === 'folder') goHome();
      }
    });

    window.addEventListener('pointerdown', () => audio.init(), { once: true });

    renderFolders();
