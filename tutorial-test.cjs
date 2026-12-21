const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url = require("node:url").pathToFileURL(require("node:path").resolve("index.html")).href;

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const mobile of [true, false]) {
      const p = await browser.newPage({
        hasTouch: mobile, isMobile: mobile,
        viewport: mobile ? {width: 375, height: 812} : {width: 1366, height: 768}
      });
      await p.goto(url);
      await p.evaluate(() => document.fonts.ready);
      const card = p.locator("#rookie");
      assert(await card.isHidden());
      await p.click("#guideBtn");
      await p.click("#learn");
      assert(await card.isVisible());
      assert.match(await card.innerText(), mobile ? /thumbstick/i : /arrow keys/i);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.argv.includes("--preview")) {
        await p.screenshot({path:"../intro-"+mobile+".png"});
        if (!mobile) {
          const png = await p.evaluate(() => {
            const c = document.createElement("canvas");
            c.width=704; c.height=400;
            const f=c.getContext("2d");
            f.fillStyle="#142a3e";f.fillRect(0,0,704,400);
            f.imageSmoothingEnabled=false;f.font="14px Anton";f.fillStyle="white";
            teams.forEach((t,i)=>{let x=i%8*88,y=Math.floor(i/8)*100;f.drawImage(helmetArt(i),x+6,y,76,76);f.fillText(t.abbr,x+30,y+92)});
            return c.toDataURL();
          });
          require("fs").writeFileSync("../../outputs/BFL-Helmet-Review.png",Buffer.from(png.split(",")[1],"base64"));
        }
      }
      await p.click("#nextLesson");
      await p.click("#prevLesson");
      assert(await p.isDisabled("#prevLesson"));
      if (mobile) await p.tap("#skipLesson");
      else for (let i=0; i<5; i++) await p.click("#nextLesson");
      assert(await card.isHidden());
      await p.reload();
      assert(await card.isHidden());
      await p.click("#guideBtn");
      await p.click("#learn");
      assert(await card.isVisible());
      await p.click("#closeGuide");
      await p.waitForSelector("#titleActions #rookie",{state:"attached"});
      assert(await card.isHidden());
      await p.click("#startBtn");
      assert(await p.isVisible("canvas"));
      await p.click("#kickBtn");
      assert(await p.evaluate(() => mode === "kick" && openingReturn() && !overlay));
      await p.evaluate(() => { g.intro = 0; launch(); render(); });
      if (mobile) assert.match(await p.textContent("#fieldInfo"), /MOVE STICK RIGHT/);
      assert(await p.evaluate(() => { g.q = 2; return !openingReturn(); }));
      await p.close();
    }
    console.log("First game tutorial passed on desktop and mobile.");
  } finally { await browser.close(); }
})();
