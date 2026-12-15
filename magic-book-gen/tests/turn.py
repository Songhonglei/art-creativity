import statistics
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def gestures(browser):
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto((ROOT / "dist/story.html").as_uri())
    page.wait_for_selector("body[data-ready]")
    page.click("#focusMode")
    assert page.evaluate("document.body.classList.contains('immersive')")
    assert not page.is_visible("#notes") and not page.is_visible("#toc")
    page.keyboard.press("Escape")
    page.wait_for_function(
        "!document.body.classList.contains('immersive')", timeout=2500
    )
    page.click(".figure button")
    assert page.locator("dialog img").evaluate("(el)=>el.complete&&el.naturalWidth>0")
    page.keyboard.press("Escape")
    page.click("#sound")
    page.wait_for_function("sound && context.state==='running'", timeout=2500)
    page.click("#sound")
    page.click("#titleButton")
    assert page.is_visible("#cover")
    page.click("#unseal")
    assert not page.is_visible("#cover")
    page.locator("#volume").wait_for()
    page.evaluate(
        "()=>Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{}))).then(()=>true)"
    )
    # Verify both faces at mid-turn, before they are removed on landing.
    motion = page.evaluate("""async()=>{
        turn(1);
        const moving = activeTurn;
        const duration = moving.effect.getTiming().duration;
        const inks = [...document.querySelectorAll('.turning .content')].map(el=>getComputedStyle(el).color);
        const lifts=moving.effect.getKeyframes();
        const curl=lifts[Math.floor(lifts.length/3)];
        if(!curl.clipPath?.startsWith("polygon")||curl.clipPath===lifts[0].clipPath)
          throw Error("The leaf must peel progressively from one corner");
        if(document.querySelectorAll('#volume .sheet').length!==4)throw Error('Extra page copy');
        const expected = getComputedStyle(document.querySelector('#spread .content')).color;
        await moving.finished;
        return [duration, inks.length, inks.every(color=>color===expected)];
    }""")
    assert motion == [960, 3, True], motion
    page.wait_for_function("!activeTurn")
    page.keyboard.press("ArrowLeft")
    page.wait_for_function("!activeTurn")
    box = page.locator("#spread").bounding_box()
    x = box["x"] + box["width"] - 14
    # Pull past the spine, then reverse. Neither the anchor nor storage may
    # advance until release, and a return to the edge must cancel.
    before = page.evaluate("[anchor, localStorage.getItem(storageKey+':anchor')]")
    page.mouse.move(x, box["y"] + 32)
    page.mouse.down()
    page.mouse.move(x - box["width"] * 0.62, box["y"] + 105, steps=8)
    page.wait_for_function("dragState?.progress>.55 && !dragState.frame")
    assert page.evaluate("dragState.leaf.fromTop && movingLeaf && !activeTurn")
    assert (
        page.evaluate("[anchor, localStorage.getItem(storageKey+':anchor')]") == before
    )
    page.mouse.move(x - 4, box["y"] + 34, steps=6)
    page.mouse.up()
    page.wait_for_function("!movingLeaf")
    assert (
        page.evaluate("[anchor, localStorage.getItem(storageKey+':anchor')]") == before
    )
    for dx in (18, 185):
        page.mouse.move(x, 320)
        page.mouse.down()
        page.mouse.move(x - dx, 320, steps=5)
        page.mouse.up()
        assert page.evaluate("index") == (0 if dx == 18 else 2)
    page.keyboard.press("ArrowLeft")
    assert page.evaluate("index===0")
    for key in ("ArrowRight", "ArrowRight", "ArrowLeft", "ArrowLeft"):
        page.keyboard.press(key)
    assert page.evaluate("chapter===0 && index===0")
    page.evaluate("()=>{turnQuality='light'; lastTurn=-Infinity;turn(1)}")
    assert page.evaluate("movingLeaf.flap.style.overflow==='hidden'")
    page.wait_for_function("!activeTurn")
    page.keyboard.press("ArrowLeft")
    page.wait_for_function("!activeTurn")
    assert page.evaluate("index===0 && !movingLeaf")
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("reduced.matches")
    page.keyboard.press("ArrowRight")
    assert page.locator(".turning").count() == 0
    page.click("#ribbon")
    page.get_by_text("收藏本页").click()
    page.keyboard.press("ArrowLeft")
    page.click("#ribbon")
    page.get_by_text("回到书签").click()
    assert page.evaluate("index===2")
    page.evaluate("layout(chapters.length-1,null,true)")
    page.click("#next")
    assert page.inner_text("#unseal") == "重读"
    page.click("#unseal")
    assert page.evaluate("index===0 && chapter===0")
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("!reduced.matches")
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("columns===1 && pageWidth<390")
    page.evaluate("()=>{lastTurn=-Infinity;turn(1)}")
    assert page.evaluate(
        "activeTurn.effect.getTiming().duration===850 && !!document.querySelector('.paper-back .blank')"
    )
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("!movingLeaf")
    assert page.evaluate("index===1 && spread.children.length===1")
    assert not errors, errors
    page.close()


def last_page(browser):
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((ROOT / "dist/story.html").as_uri())
    page.wait_for_selector("body[data-ready]")
    page.click("#sound")
    page.evaluate("layout(chapters.length-1,null,true)")
    last = page.evaluate("anchor")
    page.get_by_role("button", name="合书", exact=True).last.click()
    page.wait_for_function("!!closingBook")
    assert page.evaluate("""()=>{
      const effect=closingBook.animations[0].effect;
      const frames=effect.getKeyframes();
      return effect.getTiming().duration===2100 &&
        frames.some(f=>f.transform.includes('rotateY(90deg)')) &&
        cover.parentNode===closingBook.board && !closingBook.single;
    }""")
    page.keyboard.press("ArrowRight")
    assert page.locator(".closing-board").count() == 1
    page.wait_for_function('!closingBook && document.body.classList.contains("closed")')
    assert page.inner_text("#unseal") == "重读"
    assert page.locator(".binding-shadow,.closing-board,.flyleaf").count() == 0
    assert page.evaluate(
        'getComputedStyle(cover).transform==="none" && !cover.closest("[inert]")'
    )
    page.click("#skip")
    assert page.evaluate("anchor") == last
    page.click("#sound")

    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("columns===1 && pageWidth<390")
    page.evaluate("layout(chapters.length-1,null,true)")
    page.keyboard.press("ArrowRight")
    page.wait_for_function("closingBook?.single")
    page.keyboard.press("Escape")
    page.wait_for_function("!closingBook")
    assert page.locator("#spread>.sheet").count() == 1
    page.click("#skip")
    page.click("#next")
    page.wait_for_function("closingBook?.single")
    page.set_viewport_size({"width": 1280, "height": 720})
    page.wait_for_function("columns===2 && !closingBook")
    page.click("#skip")
    page.evaluate("layout(chapters.length-1,null,true)")
    page.click("#next")
    page.wait_for_function("!!closingBook")
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("!closingBook")
    page.click("#unseal")
    assert page.evaluate("index===0 && chapter===0 && !volume.inert")
    page.evaluate("layout(chapters.length-1,null,true)")
    page.click("#next")
    assert page.evaluate(
        '!closingBook && !cover.hidden && !document.querySelector(".closing-board")'
    )
    assert not errors, errors
    print("final close / return / replay / edge cases OK")
    page.close()


def bench(browser, url):
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.goto(url)
    page.wait_for_selector("body[data-ready]")
    opened = page.evaluate("performance.now()")
    # Measure the first fully drawn page separately, then warm both directions.
    # The first forward curl used to be cancelled on the very next frame.
    page.evaluate("""async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('#spread img')].map(i=>i.decode()));
      for(const button of ['#next','#prev']){
        lastTurn=-Infinity;
        document.querySelector(button).click();
        while(activeTurn)await new Promise(requestAnimationFrame);
      }
      await new Promise(requestAnimationFrame);
      window.handlers=[];
      window.longTasks=[];
      new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask'});
    }""")
    samples = page.evaluate("""async()=>{
      const durations=[];
      for(let i=0;i<52;i++){
        await new Promise(requestAnimationFrame);
        const t=performance.now();
        document.querySelector(i%2?'#prev':'#next').click();
        handlers.push(performance.now()-t);
        await new Promise(requestAnimationFrame);
        if(i>1)durations.push(performance.now()-t);
      }
      return durations;
    }""")
    samples.sort()
    frames = page.evaluate("""async()=>{
      lastTurn=0;
      const intervals=[];
      await new Promise(requestAnimationFrame);
      const begin=performance.now();
      document.querySelector('#next').click();
      let last=performance.now();
      handlers.push(last-begin);
      while(activeTurn){
        const now=await new Promise(requestAnimationFrame);
        intervals.push(now-last);
        last=now;
      }
      return intervals;
    }""")
    tasks = page.evaluate("longTasks")
    max_handler = page.evaluate("Math.max(...handlers)")
    print(
        "turn_mode",
        page.evaluate("turnQuality"),
        "ready_ms",
        round(opened),
        "rapid_p95_ms",
        round(samples[47], 1),
        "max_ms",
        round(max(samples), 1),
        "long_tasks",
        tasks,
        "max_handler_ms",
        round(max_handler, 1),
        "animation_median_frame_ms",
        round(statistics.median(frames), 1),
        "animation_p95_frame_ms",
        round(sorted(frames)[int(len(frames) * 0.95)], 1),
        "leftover_sheets",
        page.locator(".turning").count(),
    )
    assert (
        opened < 1500
        and samples[47] < 100
        and max_handler < 50
        and not tasks
        and not page.locator(".turning").count()
    )
    page.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        for engine in [p.chromium, p.webkit]:
            b = engine.launch()
            gestures(b)
            last_page(b)
            print(engine.name, "interaction OK")
            if engine == p.chromium:
                bench(b, (ROOT / "dist/story.html").as_uri())
            b.close()
