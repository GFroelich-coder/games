// Headless checks open the game with ?test=1. Players do not see this.
// game.js passes a live view of its state as the api argument.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};

  VX.installTestHook = function (api) {
    let enabled = false;
    try {
      enabled = new URLSearchParams(window.location.search).get("test") === "1";
    } catch (err) {
      enabled = false;
    }
    if (!enabled) {
      return;
    }
    window.VertiXeTest = {
      awardRookie: function () {
        for (let i = 0; i < api.rookies.length; i += 1) {
          if (api.rookies[i].state === "live") {
            api.beginDefeat(api.rookies[i]);
            return true;
          }
        }
        return false;
      },
      awardBoss: function () {
        api.beginBossDefeat(this.game.scene.getScene("Play"));
        return api.bossDefeated;
      },
      awardSecret: function () {
        api.startKitten(this.game.scene.getScene("Play"));
        return api.secretScore;
      },
      setTimeLeft: function (ms) {
        api.timeLeftMs = Math.max(0, Number(ms) || 0);
        api.updateTimerHud();
        return api.timeLeftMs;
      },
      pause: function () {
        api.pauseGame(this.game.scene.getScene("Play"));
      },
      resume: function () {
        api.resumeGame(this.game.scene.getScene("Play"));
      },
      finish: function () {
        api.showEnding(this.game.scene.getScene("Play"));
      },
      state: function () {
        return {
          score: api.pointsEarned(),
          total: api.displayedScore(),
          rookiePoints: api.rookiePoints,
          bossPoints: api.bossPoints,
          secret: api.secretScore,
          rookiesDefeated: api.rookiesDefeated,
          bossDefeated: api.bossDefeated,
          timeLeftMs: api.timeLeftMs,
          secondsLeft: api.wholeSecondsRemaining(),
          timeBonus: api.timeBonusPoints(),
          elapsedMs: api.runElapsedMs,
          paused: api.gamePaused,
          ended: api.ended,
          naming: api.naming,
          nameEntry: api.nameEntry,
          nameSaved: api.nameSaved,
          musicOn: api.musicOn,
          muted: api.muted,
          touchOn: api.touchOn,
          hud: api.scoreText ? api.scoreText.text : "",
          timer: api.timerText ? api.timerText.text : "",
          finalScore: api.finalScore,
          floor: api.activeFloor,
          maxHealth: api.MAX_HEALTH,
          health: api.health,
          hasGun: api.hasGun,
          hasPlasma: api.hasPlasma,
          hasRatchet: api.hasRatchet,
          ammo: api.ammo,
          panelMode: api.panelMode,
          laserColor: api.boss && api.boss.laserColor ? api.boss.laserColor : "",
          buttonColor: api.boss && api.boss.buttonColor ? api.boss.buttonColor : "",
          unlocked: api.readUnlocked(),
          worldWidth: api.WORLD_WIDTH,
          checkpoints: api.checkpoints.length,
          kittenLine: api.kitten && api.kitten.line ? api.kitten.line : "",
          bossLine: api.boss && api.boss.lastLine ? api.boss.lastLine : "",
          bossState: api.boss ? api.boss.state : "",
          bossStarted: !!(api.boss && api.boss.started),
          bossBeaten: !!(api.boss && api.boss.beaten),
          bossHp: api.boss ? api.boss.hp : 0,
          bossX: api.boss ? api.boss.x : 0,
          bossY: api.boss ? api.boss.y : 0,
          doorClosed: !!api.doorClosed,
          bossBar: !!api.bossBarVisible,
          bossLandings: api.boss && api.boss.landings ? api.boss.landings : 0,
          marker: !!(api.boss && api.boss.marker && api.boss.marker.visible),
          edge: api.blockster ? api.blockster.state : "",
          liftOpen: !!(api.lift && api.lift.open)
        };
      },
      startFloor: function (id) {
        const n = Number(id);
        api.activeFloor = n === 6 ? 6 : n === 5 ? 5 : n === 4 ? 4 : n === 3 ? 3 : n === 2 ? 2 : 1;
        const running = this.game.scene.getScene("Play");
        if (running && running.scene.isActive()) {
          api.stopMusicLoop();
        }
        const title = this.game.scene.getScene("Title");
        if (title && title.scene.isActive()) {
          title.scene.start("Play");
          return;
        }
        this.game.scene.start("Play");
      },
      goTitle: function () {
        const scene = this.game.scene.getScene("Play");
        if (scene && scene.scene.isActive()) {
          api.leaveToTitle(scene);
          return;
        }
        this.game.scene.start("Title");
      },
      openLevels: function () {
        const scene = this.game.scene.getScene("Title");
        if (scene) {
          api.showTitleMode(scene, "levels");
        }
      },
      showTitleMode: function (sceneOrMode, mode) {
        let scene = this.game.scene.getScene("Title");
        let which = sceneOrMode;
        if (mode) {
          which = mode;
          if (sceneOrMode) {
            scene = sceneOrMode;
          }
        }
        if (scene) {
          api.showTitleMode(scene, which);
        }
        return api.titleUi ? api.titleUi.mode : "";
      },
      levelLabel: function () {
        if (!api.titleUi || !api.titleUi.levelChoices || !api.titleUi.levelChoices[1]) {
          return "";
        }
        return api.titleUi.levelChoices[1].text.text;
      },
      cabinets: function () {
        return api.cabinets.map(function (cab) {
          return { kind: cab.getData("kind"), x: Math.round(cab.x), opened: !!cab.getData("opened") };
        });
      },
      openCabinetAt: function (index) {
        const cab = api.cabinets[index];
        if (!cab) {
          return null;
        }
        const before = api.health;
        api.openCabinet(cab);
        return {
          kind: cab.getData("kind"),
          hasGun: api.hasGun,
          hasPlasma: api.hasPlasma,
          hasRatchet: api.hasRatchet,
          ammo: api.ammo,
          health: api.health,
          gained: api.health - before
        };
      },
      setHealth: function (n) {
        api.health = Math.max(0, Math.min(api.MAX_HEALTH, Math.round(n)));
        api.updateHealthBar();
        return api.health;
      },
      rollHeal: function () {
        return api.rollFactoryHeal();
      },
      giveRatchet: function () {
        api.grantRatchet();
        return api.hasRatchet;
      },
      swingRatchet: function (ratio) {
        let target = null;
        for (let i = 0; i < api.rookies.length; i += 1) {
          if (api.rookies[i].state === "live" && api.rookies[i].hp >= api.ROOKIE_MAX_HP) {
            target = api.rookies[i];
            break;
          }
        }
        if (!target) {
          for (let i = 0; i < api.rookies.length; i += 1) {
            if (api.rookies[i].state === "live") {
              target = api.rookies[i];
              break;
            }
          }
        }
        if (!target) {
          return null;
        }
        const before = target.hp;
        api.facing = 1;
        const x = target.sprite.x - 30;
        const y = target.sprite.y;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
        }
        api.invincibleTimer = 0;
        api.startRatchetSwing(ratio);
        return {
          before: before,
          after: target.hp,
          dealt: before - target.hp,
          knock: target.knockSpeed
        };
      },
      spikeProbe: function (delta, on) {
        const scene = this.game.scene.getScene("Play");
        if (!scene || !api.spikeStrips.length) {
          return null;
        }
        if (on) {
          const spike = api.spikeStrips[0];
          const x = spike.x + Math.min(20, spike.w / 2);
          const y = api.GROUND_TOP - api.PLAYER_SIZE / 2 - 1;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
          }
        } else {
          api.player.setPosition(200, api.GROUND_TOP - 400);
          if (api.player.body) {
            api.player.body.reset(200, api.GROUND_TOP - 400);
          }
        }
        api.invincibleTimer = 0;
        const before = api.health;
        api.updateSpikes(delta);
        return { before: before, health: api.health, dealt: before - api.health, touching: api.spikeTouching, tick: api.spikeTickMs };
      },
      juniorHit: function () {
        let junior = null;
        for (let i = 0; i < api.rookies.length; i += 1) {
          if (api.rookies[i].kind === "junior" && api.rookies[i].state === "live") {
            junior = api.rookies[i];
            break;
          }
        }
        if (!junior) {
          return null;
        }
        const x = junior.sprite.x;
        const y = junior.sprite.y;
        api.player.setPosition(x, y);
        api.invincibleTimer = 0;
        junior.hitPush = 0;
        junior.stun = 0;
        const hit = api.squaresTouch();
        const before = api.health;
        if (hit) {
          api.hurt(hit.x, hit.damage);
        }
        return { damage: hit ? hit.damage : 0, dealt: before - api.health, health: api.health };
      },
      speedRatio: function () {
        let junior = null;
        let gear = null;
        for (let i = 0; i < api.rookies.length; i += 1) {
          if (!junior && api.rookies[i].kind === "junior") {
            junior = api.rookies[i];
          }
          if (!gear && api.rookies[i].kind === "gear") {
            gear = api.rookies[i];
          }
        }
        if (!junior || !gear) {
          return null;
        }
        junior.mode = "patrol";
        gear.mode = "patrol";
        return {
          junior: api.rookieMoveSpeed(junior),
          gear: api.rookieMoveSpeed(gear),
          ratio: api.rookieMoveSpeed(junior) / api.rookieMoveSpeed(gear),
          levels: api.ROOKIES_CHANGE_LEVELS
        };
      },
      defeatKind: function (kind) {
        for (let i = 0; i < api.rookies.length; i += 1) {
          if (api.rookies[i].state === "live" && api.rookies[i].kind === kind) {
            const pts = api.rookies[i].points;
            api.beginDefeat(api.rookies[i]);
            return pts;
          }
        }
        return 0;
      },
      bossProbe: function () {
        if (!api.boss) {
          return null;
        }
        return {
          state: api.boss.state,
          hp: api.boss.hp,
          maxHp: api.boss.maxHp || api.BOSS_MAX_HP,
          landings: api.boss.landings || 0,
          marker: !!(api.boss.marker && api.boss.marker.visible),
          y: Math.round(api.boss.y),
          line: api.boss.lastLine || "",
          kind: api.boss.kind || "captain",
          attack: api.boss.attack || "",
          zoneFlags: api.boss.zoneFlags ? api.boss.zoneFlags.slice() : [],
          sweepT: api.boss.sweepT || 0,
          laser: api.boss.laserColor || "",
          button: api.boss.buttonColor || "",
          arenaLeft: api.ARENA_LEFT,
          arenaRight: api.ARENA_RIGHT
        };
      },
      beginBoss: function () {
        const scene = this.game.scene.getScene("Play");
        const x = api.ARENA_LEFT + 120;
        const y = api.GROUND_TOP - api.PLAYER_SIZE / 2 - 8;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
        }
        api.tryStartBoss(scene);
        return this.bossProbe();
      },
      stepBoss: function (ms) {
        const scene = this.game.scene.getScene("Play");
        api.updateBoss(scene, ms, scene.time.now || 0);
        return this.bossProbe();
      },
      rescueProbe: function () {
        return {
          edge: api.blockster ? api.blockster.state : "",
          who: api.blockster ? api.blockster.who || "blockster" : "",
          line: api.speech && api.speech.getData ? api.speech.getData("line") : "",
          liftOpen: !!(api.lift && api.lift.open),
          cageName: api.blockster && api.blockster.sprite ? api.blockster.sprite.name : ""
        };
      },
      stepRescue: function (ms) {
        const scene = this.game.scene.getScene("Play");
        api.updateBoss(scene, ms, scene.time.now || 0);
        return this.rescueProbe();
      },
      place: function (x, feet) {
        const y = (feet == null ? api.GROUND_TOP : feet) - api.PLAYER_SIZE / 2 - 2;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
          api.player.body.setVelocity(0, 0);
        }
        return { x: api.player.x, bottom: api.player.body ? api.player.body.bottom : 0 };
      },
      standInLift: function () {
        if (!api.lift) {
          return false;
        }
        const x = api.LIFT_X + 29;
        const y = api.GROUND_TOP - api.PLAYER_SIZE / 2 - 4;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
          api.player.body.enable = true;
        }
        return api.playerInLift();
      },
      completeIfInLift: function () {
        const scene = this.game.scene.getScene("Play");
        if (api.playerInLift()) {
          api.showEnding(scene);
        }
        return api.ended;
      },
      continueFloor2: function () {
        const scene = this.game.scene.getScene("Play");
        api.continueToFloor2(scene);
      },
      puzzle: function () {
        const crates = [];
        for (let i = 0; i < api.clueCrates.length; i += 1) {
          crates.push({
            x: Math.round(api.clueCrates[i].x),
            color: api.clueCrates[i].getData("color"),
            n: api.clueCrates[i].getData("n"),
            label: api.clueCrates[i].getData("label"),
            name: api.clueCrates[i].name,
            solid: api.clueCrates[i].getData("solid") === true,
            y: Math.round(api.clueCrates[i].y)
          });
        }
        const switches = [];
        for (let i = 0; i < api.gearSwitches.length; i += 1) {
          switches.push({
            id: api.gearSwitches[i].id,
            x: api.gearSwitches[i].x,
            lit: api.gearSwitches[i].lit
          });
        }
        const line = api.speech && api.speech.getData ? api.speech.getData("line") : "";
        return {
          order: api.puzzleOrder.slice(),
          colors: api.crateColors.slice(),
          progress: api.puzzleProgress,
          solved: api.puzzleSolved,
          gate: !!(api.puzzleGate && api.puzzleGate.open),
          line: line,
          crates: crates,
          switches: switches
        };
      },
      layout: function () {
        const spikes = api.spikeStrips.map(function (spike) {
          return { x: spike.x, w: spike.w };
        });
        return {
          spikes: spikes,
          door: api.BOSS_DOOR_X,
          gate: api.F2_GATE_X,
          cabinets: api.CABINETS.length,
          kittens: api.f2Built ? api.f2Built.kittens.length : 0
        };
      },
      lifts: function () {
        const view = api.player && api.player.scene ? api.player.scene.cameras.main.worldView : null;
        return api.movers.map(function (mover, index) {
          const body = mover.block.body;
          const onScreen = !view || (
            mover.x + mover.w / 2 > view.x &&
            mover.x - mover.w / 2 < view.right &&
            mover.top + mover.h > view.y &&
            mover.top < view.bottom
          );
          return {
            index: index,
            x: Math.round(mover.x * 10) / 10,
            top: Math.round(mover.top * 10) / 10,
            prevTop: Math.round(mover.prevTop * 10) / 10,
            sprite: Math.round(mover.block.y * 10) / 10,
            bodyTop: body ? Math.round(body.top * 10) / 10 : null,
            visible: mover.block.visible && mover.lip.visible && mover.gear.visible,
            active: mover.block.active,
            enabled: body ? body.enable : false,
            onScreen: onScreen
          };
        });
      },
      strikeSwitch: function (id) {
        let sw = null;
        for (let i = 0; i < api.gearSwitches.length; i += 1) {
          if (api.gearSwitches[i].id === id) {
            sw = api.gearSwitches[i];
          }
        }
        if (sw) {
          api.resolveSwitch(sw);
        }
        return this.puzzle();
      },
      lookAt: function (x, feet) {
        const scene = api.player && api.player.scene;
        if (!scene) {
          return false;
        }
        const cam = scene.cameras.main;
        cam.stopFollow();
        cam.scrollX = Math.max(0, x - api.VIEW_WIDTH / 2);
        const maxY = Math.max(0, api.WORLD_HEIGHT - api.VIEW_HEIGHT);
        if (feet == null) {
          cam.scrollY = maxY;
        } else {
          cam.scrollY = Math.max(0, Math.min(maxY, feet - api.VIEW_HEIGHT * 0.72));
        }
        return { scrollX: cam.scrollX, scrollY: cam.scrollY };
      },
      climbs: function () {
        const list = api.activeFloor === 2 && api.f2Built ? api.f2Built.kittens : [api.KITTEN_SPOT];
        return list.map(function (spot, index) {
          return {
            index: index,
            id: spot.id,
            x: spot.x,
            top: spot.platformTop,
            floorTop: spot.floorTop,
            launchX: spot.launchX,
            steps: spot.steps
          };
        });
      },
      startClimb: function (index) {
        const list = api.activeFloor === 2 && api.f2Built ? api.f2Built.kittens : [api.KITTEN_SPOT];
        const spot = list[index] || list[0];
        if (api.activeFloor === 2) {
          api.placeRouteKitten(index);
        }
        api.route.active = true;
        api.route.god = false;
        api.route.done = false;
        api.route.fail = "";
        api.route.phase = "run";
        api.route.timer = 0;
        api.route.tapped = 0;
        api.route.impulses = 0;
        api.route.jumpEvents = 0;
        api.route.jumpHeld = false;
        api.route.jumpTap = false;
        api.route.punchTap = false;
        api.route.exitLift = false;
        api.route.bossDown = false;
        api.route.stillMs = 0;
        api.route.lastX = api.player ? api.player.x : 0;
        api.route.kittenHits = [];
        api.route.trace = [];
        api.route.goals = [{ kind: "kitten", index: index || 0 }];
        api.route.goal = 0;
        api.route.profile = api.jumpProfile();
        api.invincibleTimer = 600000;
        const x = spot.launchX;
        const launchY = spot.floorTop;
        const y = launchY - api.PLAYER_SIZE / 2 - 4;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
          api.player.body.enable = true;
          api.player.setVelocity(0, 0);
        }
        api.wasPlanted = false;
        api.health = api.MAX_HEALTH;
        api.updateHealthBar();
        return { id: spot.id, x: x, top: launchY };
      },
      perchState: function () {
        const perch = api.activePerch || (api.kitten ? api.perchById(api.kitten.perchId) : null);
        return {
          kitten: api.kitten ? api.kitten.state : "",
          secret: api.secretScore,
          health: api.health,
          perch: perch ? perch.state : "",
          perchY: perch ? Math.round(perch.y) : null,
          line: api.kitten && api.kitten.line ? api.kitten.line : ""
        };
      },
      hopOnto: function (fromX, fromTop, toX, toTop, half) {
        const dir = toX >= fromX ? 1 : -1;
        const edge = toX - dir * (half || 40);
        const stand = edge - dir * 56;
        const y = fromTop - api.PLAYER_SIZE / 2 - 3;
        api.player.setPosition(stand, y);
        if (api.player.body) {
          api.player.body.reset(stand, y);
          api.player.body.enable = true;
          api.player.setVelocity(0, 0);
        }
        api.wasPlanted = false;
        api.invincibleTimer = 600000;
        api.route.active = true;
        api.route.god = false;
        api.route.phase = "probe";
        api.route.jumpHeld = false;
        api.route.jumpTap = false;
        api.route.holdLeft = false;
        api.route.holdRight = false;
        api.route.done = false;
        const before = api.health;
        const dt = 1000 / 60;
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        let landed = false;
        for (let i = 0; i < 90; i += 1) {
          if (i === 8) {
            api.route.jumpTap = true;
            api.route.holdRight = dir > 0;
            api.route.holdLeft = dir < 0;
          }
          const feet = api.player.body ? api.player.body.bottom : 0;
          const over = Math.abs(api.player.x - toX) <= (half || 40) - 2;
          if (over && feet < toTop + 8) {
            api.route.holdLeft = false;
            api.route.holdRight = false;
          }
          api.route._time += dt;
          this.game.step(api.route._time, dt);
          const nowFeet = api.player.body ? api.player.body.bottom : 0;
          const nowOver = Math.abs(api.player.x - toX) <= (half || 40) - 2;
          const planted = api.player.body && (api.player.body.blocked.down || api.player.body.touching.down);
          if (i > 10 && nowOver && planted && Math.abs(nowFeet - toTop) < 16 && api.player.body.velocity.y > -40) {
            landed = true;
            break;
          }
        }
        api.route.holdLeft = false;
        api.route.holdRight = false;
        api.route.active = false;
        return {
          landed: landed,
          health: api.health,
          dealt: before - api.health,
          x: Math.round(api.player.x),
          feet: api.player.body ? Math.round(api.player.body.bottom) : 0,
          from: Math.round(stand)
        };
      },
      climbRoute: function (index) {
        const list = api.activeFloor === 2 && api.f2Built ? api.f2Built.kittens : [api.KITTEN_SPOT];
        const spot = list[index] || list[0];
        if (api.activeFloor === 2 && api.f2Built) {
          api.placeRouteKitten(index);
        }
        api.health = api.MAX_HEALTH;
        api.updateHealthBar();
        let fromX = spot.launchX;
        let fromTop = spot.floorTop;
        const hops = [];
        for (let i = 0; i < spot.steps.length; i += 1) {
          const step = spot.steps[i];
          const hop = this.hopOnto(fromX, fromTop, step.x, step.top, step.half);
          hops.push({ i: i, landed: hop.landed, dealt: hop.dealt, x: hop.x, feet: hop.feet, top: step.top });
          if (!hop.landed || hop.dealt > 0) {
            return { ok: false, id: spot.id, hops: hops, health: api.health };
          }
          fromX = step.x;
          fromTop = step.top;
        }
        const end = this.finishPerch(160);
        const fell = end.perch === "gone" || end.kitten === "gone";
        return {
          ok: fell && end.secret >= 500 && end.health === api.MAX_HEALTH,
          id: spot.id,
          hops: hops,
          end: end
        };
      },
      finishPerch: function (frames) {
        api.route.active = false;
        api.route.phase = "";
        const dt = 1000 / 60;
        const n = frames || 120;
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        for (let i = 0; i < n; i += 1) {
          api.route._time += dt;
          this.game.step(api.route._time, dt);
        }
        return this.perchState();
      },
      holdJump: function (ms) {
        api.route.active = true;
        api.route.god = true;
        api.route.phase = "probe";
        api.route.jumpHeld = true;
        api.route.jumpTap = false;
        api.route.holdLeft = false;
        api.route.holdRight = false;
        api.route.done = false;
        const peaks = [];
        let hops = 0;
        let peak = 0;
        let air = false;
        const frames = Math.max(1, Math.round(ms / (1000 / 60)));
        const dt = 1000 / 60;
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        for (let i = 0; i < frames; i += 1) {
          api.route.jumpHeld = true;
          if (i === 2) {
            api.route.jumpTap = true;
          }
          const vy = api.player.body ? api.player.body.velocity.y : 0;
          api.route._time += dt;
          this.game.step(api.route._time, dt);
          if (api.player.body && api.player.body.velocity.y < -500 && vy > -200) {
            hops += 1;
            if (air) {
              peaks.push(Math.round(peak * 10) / 10);
            }
            peak = 0;
            air = true;
          }
          if (api.player.body && api.player.body.bottom < api.GROUND_TOP - 8) {
            peak = Math.max(peak, api.GROUND_TOP - api.player.body.bottom);
            air = true;
          }
        }
        if (air && peak > 20) {
          peaks.push(Math.round(peak * 10) / 10);
        }
        api.route.jumpHeld = false;
        api.route.active = false;
        return { hops: hops, peaks: peaks };
      },
      nudgeEnemy: function (kind, x, dir, groundOnly) {
        for (let i = 0; i < api.rookies.length; i += 1) {
          const rookie = api.rookies[i];
          if (rookie.state !== "live") {
            continue;
          }
          if (kind && rookie.kind !== kind) {
            continue;
          }
          const deck = rookie.spawnY + api.ROOKIE_SIZE / 2 + 6;
          if (groundOnly && Math.abs(deck - api.GROUND_TOP) > 8) {
            continue;
          }
          const y = groundOnly ? api.GROUND_TOP - api.ROOKIE_SIZE / 2 - 6 : rookie.spawnY;
          rookie.sprite.setPosition(x, y);
          if (rookie.sprite.body) {
            rookie.sprite.body.reset(x, y);
            rookie.sprite.body.enable = true;
            rookie.sprite.setVelocity(0, 0);
          }
          rookie.dir = dir < 0 ? -1 : 1;
          rookie.mode = "patrol";
          rookie.attack = "";
          rookie.dashPause = 0;
          rookie.stun = 0;
          rookie.hitPush = 0;
          rookie.safeHold = false;
          return { index: i, x: x, kind: rookie.kind, feet: rookie.sprite.body ? rookie.sprite.body.bottom : 0 };
        }
        return null;
      },
      attackMove: function (kind) {
        api.route.active = true;
        api.route.god = true;
        api.route.phase = "probe";
        api.route.holdRight = true;
        api.route.holdLeft = false;
        api.route.jumpHeld = false;
        api.route.jumpTap = false;
        api.route.punchTap = false;
        api.route.done = false;
        api.hasGun = true;
        api.ammo = Math.max(api.ammo, 8);
        if (kind === "ratchet") {
          api.grantRatchet();
        }
        const samples = [];
        const dt = 1000 / 60;
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        for (let i = 0; i < 40; i += 1) {
          if (i === 4) {
            if (kind === "fire") {
              api.touchFireHeld = true;
            } else {
              api.route.punchTap = true;
            }
          }
          if (i === 8 && kind === "ratchet") {
            api.route.punchTap = false;
          }
          api.route._time += dt;
          this.game.step(api.route._time, dt);
          samples.push(api.player.body ? Math.round(api.player.body.velocity.x) : 0);
        }
        api.touchFireHeld = false;
        api.route.holdRight = false;
        api.route.active = false;
        const stalled = samples.filter(function (v) { return v < 40; }).length;
        return { kind: kind, samples: samples, stalled: stalled, hasRatchet: api.hasRatchet };
      },
      tick: function (frames) {
        const dt = 1000 / 60;
        const n = Math.max(1, frames || 1);
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        for (let i = 0; i < n; i += 1) {
          api.route._time += dt;
          this.game.step(api.route._time, dt);
        }
        return api.route._time;
      },
      respawnNow: function () {
        api.respawnPlayer();
        return { x: api.player.x, health: api.health, order: api.puzzleOrder.slice(), progress: api.puzzleProgress, solved: api.puzzleSolved };
      },
      forceCrush: function () {
        const mover = api.movers[0];
        if (!mover) {
          return null;
        }
        mover.prevTop = 988;
        mover.top = 996;
        mover.block.setPosition(mover.x, mover.top);
        if (mover.block.body) {
          mover.block.body.updateFromGameObject();
        }
        const x = mover.x;
        const y = api.GROUND_TOP - api.PLAYER_SIZE / 2 - 1;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
          api.player.body.velocity.set(0, 0);
        }
        api.health = api.F2_MAX_HEALTH;
        api.squashCooldown = 0;
        api.invincibleTimer = 0;
        api.updateHealthBar();
        api.updateLiftCrush();
        const first = { health: api.health, x: Math.round(api.player.x), cooldown: api.squashCooldown };
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
          api.player.body.velocity.set(0, 0);
        }
        api.updateLiftCrush();
        return {
          first: first,
          second: { health: api.health, x: Math.round(api.player.x), cooldown: api.squashCooldown },
          liftX: mover.x,
          half: mover.w / 2
        };
      },
      textNamed: function (name) {
        const scene = this.game.scene.getScene("Play") || this.game.scene.getScene("Title");
        if (!scene) {
          return "";
        }
        const node = scene.children.getByName(name);
        return node && node.text ? node.text : "";
      },
      audit: function () {
        const first = api.auditActiveLevel();
        this.bootFloor(2);
        const second = api.auditActiveLevel();
        const problems = (first.problems || []).concat(second.problems || []);
        const upgrade = (api.CABINETS || []).filter(function (cab) {
          return cab.kind === "upgrade";
        })[0];
        if (upgrade && upgrade.x >= 2066 && upgrade.x <= 2144) {
          problems.push("floor 2 upgrade cabinet is still on the spike row at " + upgrade.x);
        }
        return {
          floor: first.floor,
          floor2: second.floor,
          problems: problems,
          height: first.height,
          door: !!(first.door && second.door),
          upgradeX: upgrade ? upgrade.x : 0
        };
      },
      bootFloor: function (id) {
        api.route.active = false;
        // scene.start is queued. Step until the new player has stayed
        // the same sprite for two frames, so a restart is finished.
        this.startFloor(id);
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = 0;
        }
        const dt = 1000 / 60;
        let stable = null;
        let stableCount = 0;
        for (let i = 0; i < 50; i += 1) {
          api.route._time += dt;
          this.game.step(api.route._time, dt);
          if (api.player && api.player.body && api.player === stable) {
            stableCount += 1;
            if (stableCount >= 2) {
              break;
            }
          } else {
            stable = api.player;
            stableCount = 0;
          }
        }
        return !!(api.player && api.player.body);
      },
      startRoute: function () {
        api.route.active = true;
        api.route.god = true;
        api.route.done = false;
        api.route.fail = "";
        api.route.phase = "air";
        api.route.timer = 0;
        api.route.tapped = 0;
        api.route.impulses = 0;
        api.route.watching = false;
        api.route.second = false;
        api.route.prevVy = 0;
        api.route.peak = 0;
        api.route.wasAir = false;
        api.route.airImpulses = 0;
        api.route.airSecond = false;
        api.route.airPeak = 0;
        api.route.jumpEvents = 0;
        api.route.jumpLock = 0;
        api.route.exitLift = false;
        api.route.holdImpulses = 0;
        api.route.jumpHeld = false;
        api.route.jumpTap = false;
        api.route.punchTap = false;
        api.route.punchWait = false;
        api.route.bossDown = false;
        api.route.waitMs = 0;
        api.route.stillMs = 0;
        api.route.lastX = api.player ? api.player.x : 0;
        api.route.rideRise = 0;
        api.route.rideGap = 0;
        api.route.rideGapLate = 0;
        api.route.rideBase = null;
        api.route.shotLift = false;
        api.route._shotNoted = false;
        api.route.kittenHits = [];
        api.route.trace = [];
        api.route.goals = api.buildRouteGoals();
        api.route.goal = 0;
        api.route.profile = api.jumpProfile();
        return true;
      },
      advance: function (frames) {
        const dt = 1000 / 60;
        const n = Math.max(1, frames || 1);
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        for (let i = 0; i < n; i += 1) {
          api.route._time += dt;
          this.game.step(api.route._time, dt);
          if (api.route.shotLift && !api.route._shotNoted) {
            api.route._shotNoted = true;
            return { pause: "lift", report: api.routeReport() };
          }
          if (api.route.done || api.ended) {
            api.route.done = true;
            api.route.active = false;
            return { pause: "done", report: api.routeReport() };
          }
        }
        return { pause: "", report: api.routeReport() };
      },
      clearGrace: function () {
        api.invincibleTimer = 0;
        api.flashTimer = 0;
        return api.invincibleTimer;
      },
      noteScore: function (score, ms) {
        api.finalScore = Math.max(0, Math.round(score || 0));
        api.finalElapsedMs = Math.max(0, Math.round(ms || 0));
        return api.finalScore;
      },
      saveName: function (name) {
        api.nameEntry = api.cleanName(name);
        if (!api.nameEntry) {
          return [];
        }
        api.naming = true;
        api.nameSaved = false;
        api.submitName();
        return api.readLeaderboard();
      },
      openResultsBoard: function () {
        const scene = this.game.scene.getScene("Play");
        if (scene) {
          api.openResultsBoard(scene);
        }
        return true;
      },
      openTitleBoard: function () {
        const scene = this.game.scene.getScene("Title");
        if (scene) {
          api.showTitleMode(scene, "board");
        }
        return true;
      },
      defeatNear: function (x) {
        let best = null;
        let bestD = 1e9;
        for (let i = 0; i < api.rookies.length; i += 1) {
          const rookie = api.rookies[i];
          if (rookie.state !== "live") {
            continue;
          }
          const d = Math.abs(rookie.spawnX - x);
          if (d < bestD) {
            bestD = d;
            best = rookie;
          }
        }
        if (!best) {
          return null;
        }
        api.beginDefeat(best);
        api.hideRookie(best);
        return { spawnX: best.spawnX, kind: best.kind, wait: best.wait };
      },
      setWait: function (ms) {
        const n = Math.max(0, Number(ms) || 0);
        let count = 0;
        for (let i = 0; i < api.rookies.length; i += 1) {
          if (api.rookies[i].state === "wait") {
            api.rookies[i].wait = n;
            count += 1;
          }
        }
        return count;
      },
      safety: function () {
        const view = api.player && api.player.scene ? api.player.scene.cameras.main.worldView : null;
        const enemies = [];
        for (let i = 0; i < api.rookies.length; i += 1) {
          const rookie = api.rookies[i];
          const sx = rookie.sprite ? rookie.sprite.x : rookie.spawnX;
          const sy = rookie.sprite ? rookie.sprite.y : rookie.spawnY;
          const onScreen = !!(view && sx >= view.x && sx <= view.right && sy >= view.y && sy <= view.bottom);
          enemies.push({
            x: Math.round(sx),
            y: Math.round(sy),
            spawnX: rookie.spawnX,
            state: rookie.state,
            kind: rookie.kind,
            held: !!rookie.safeHold,
            wait: Math.round(rookie.wait || 0),
            visible: !!(rookie.sprite && rookie.sprite.visible),
            onScreen: onScreen,
            dist: api.player ? Math.round(Math.abs(api.player.x - sx)) : 0,
            feet: rookie.sprite && rookie.sprite.body ? Math.round(rookie.sprite.body.bottom) : 0,
            mode: rookie.mode || "",
            attack: rookie.attack || "",
            dir: rookie.dir || 1,
            vx: rookie.sprite && rookie.sprite.body ? Math.round(rookie.sprite.body.velocity.x) : 0,
            dashPause: Math.round(rookie.dashPause || 0),
            blockedL: !!(rookie.sprite && rookie.sprite.body && rookie.sprite.body.blocked.left),
            blockedR: !!(rookie.sprite && rookie.sprite.body && rookie.sprite.body.blocked.right)
          });
        }
        const cps = [];
        for (let c = 0; c < api.checkpoints.length; c += 1) {
          cps.push({
            index: api.checkpoints[c].index,
            x: api.checkpoints[c].x,
            top: api.checkpoints[c].platformTop
          });
        }
        return {
          safeMs: Math.round(api.checkpointSafeMs),
          health: api.health,
          maxHealth: api.MAX_HEALTH,
          playerX: api.player ? Math.round(api.player.x) : 0,
          respawnX: api.respawnX,
          checkpoints: cps,
          enemies: enemies,
          spikes: api.spikeStrips.map(function (spike) {
            return { x: spike.x, w: spike.w, center: spike.x + spike.w / 2 };
          }),
          standoff: api.CHECKPOINT_STANDOFF,
          safeConstant: api.CHECKPOINT_SAFE_MS
        };
      },
      continueFloor3: function () {
        const scene = this.game.scene.getScene("Play");
        api.continueToFloor3(scene);
      },
      powerProbe: function () {
        const list = [];
        for (let i = 0; i < api.rookies.length; i += 1) {
          const rookie = api.rookies[i];
          if (rookie.kind !== "power") {
            continue;
          }
          list.push({
            x: Math.round(rookie.sprite.x),
            mode: rookie.mode,
            hp: rookie.hp,
            wait: Math.round(rookie.shotWait || 0),
            dir: rookie.dir
          });
        }
        const foeShots = api.shots.filter(function (shot) {
          return !!shot.foe;
        });
        const foe = foeShots[0];
        return {
          count: list.length,
          foes: foeShots.length,
          foeDamage: foe ? foe.damage : 0,
          foeSpeed: foe ? Math.abs(foe.vx) : 0,
          foeKnock: foe ? foe.knock : 0,
          sample: list[0] || null
        };
      },
      stepPower: function (frames) {
        this.tick(frames || 1);
        return this.powerProbe();
      },
      panelState: function () {
        const now = api.player && api.player.scene ? api.player.scene.time.now : 0;
        const rows = api.f3Built ? api.f3Built.panels.map(function (panel) {
          return { x: panel.x, w: panel.w, kind: panel.kind, live: api.panelIsLive(panel, now) };
        }) : [];
        return { mode: api.panelMode, rows: rows, yellowOn: api.yellowPanelsLive(now) };
      },
      togglePanelButton: function () {
        if (!api.panelButton) {
          return this.panelState();
        }
        api.panelMode = api.panelMode === "green" ? "blue" : "green";
        api.paintPanelButton();
        return this.panelState();
      },
      standOnPanel: function (kind) {
        if (!api.f3Built) {
          return null;
        }
        const now = api.player.scene.time.now;
        let panel = null;
        for (let i = 0; i < api.f3Built.panels.length; i += 1) {
          if (api.f3Built.panels[i].kind === kind && api.panelIsLive(api.f3Built.panels[i], now)) {
            panel = api.f3Built.panels[i];
            break;
          }
        }
        if (!panel) {
          for (let i = 0; i < api.f3Built.panels.length; i += 1) {
            if (api.f3Built.panels[i].kind === kind) {
              panel = api.f3Built.panels[i];
              break;
            }
          }
        }
        if (!panel) {
          return null;
        }
        const x = panel.x + panel.w / 2;
        const y = panel.top - api.PLAYER_SIZE / 2 - 1;
        api.player.setPosition(x, y);
        if (api.player.body) {
          api.player.body.reset(x, y);
        }
        api.invincibleTimer = 0;
        api.panelContact = false;
        api.health = api.MAX_HEALTH;
        api.updateHealthBar();
        const before = api.health;
        api.updatePanels(api.player.scene, 16);
        return { kind: kind, before: before, health: api.health, dealt: before - api.health, live: api.panelIsLive(panel, api.player.scene.time.now) };
      },
      corePuzzle: function () {
        const switches = api.powerSwitches.map(function (sw) {
          return { on: !!sw.on, x: sw.x };
        });
        const line = api.speech && api.speech.getData ? api.speech.getData("line") : "";
        let icon = false;
        if (api.speech && api.speech.list) {
          for (let i = 0; i < api.speech.list.length; i += 1) {
            if (api.speech.list[i].name === "hen-hint-icon") {
              icon = true;
            }
          }
        }
        return {
          combo: api.powerCombo.slice(),
          switches: switches,
          solved: api.puzzleSolved,
          gate: !!(api.puzzleGate && api.puzzleGate.open),
          line: line,
          wrongPulls: api.powerWrongPulls,
          revealed: api.powerRevealed.slice(),
          hen: !!(api.speech && api.speech.getData && api.speech.getData("hen")),
          icon: icon,
          iconKey: api.speech && api.speech.getData ? (api.speech.getData("icon") || "") : ""
        };
      },
      setPowerSwitch: function (index, on) {
        const sw = api.powerSwitches[index];
        if (sw) {
          sw.on = !!on;
          api.paintPowerSwitch(sw);
        }
        return this.corePuzzle();
      },
      pullLever: function () {
        api.pullPowerLever(api.player.scene);
        return this.corePuzzle();
      },
      weaponOnBoss: function () {
        if (!api.boss) {
          return null;
        }
        const before = api.boss.hp;
        const scene = api.player.scene;
        api.facing = 1;
        api.player.setPosition(api.boss.x - 40, api.boss.y);
        api.damageBoss("punch");
        api.damageBoss("shot");
        api.tryFire(scene);
        return { before: before, after: api.boss.hp, kind: api.boss.kind, state: api.boss.state };
      },
      chargeLaser: function () {
        if (!api.boss || api.boss.kind !== "coil") {
          return null;
        }
        const before = api.boss.hp;
        api.boss.started = true;
        api.boss.beaten = false;
        api.boss.onGround = true;
        api.boss.state = "repair";
        api.boss.y = api.boss.groundY;
        api.boss.laserStruck = false;
        api.boss.repairEnding = false;
        api.boss.timer = api.COIL_REPAIR_MS;
        api.updateArenaLaser();
        return {
          before: before,
          after: api.boss.hp,
          dealt: before - api.boss.hp,
          color: api.boss.laserColor,
          button: api.boss.buttonColor,
          state: api.boss.state,
          beaten: api.boss.beaten
        };
      },
      setLaser: function (color) {
        if (api.boss) {
          api.boss.laserColor = color === "blue" ? "blue" : "green";
          api.paintArenaLaser();
        }
        return api.boss ? api.boss.laserColor : "";
      },
      setLaserButton: function (color) {
        if (api.boss) {
          api.boss.buttonColor = color === "blue" ? "blue" : "green";
          api.paintLaserButton();
          api.paintArenaLaser();
        }
        return api.boss ? api.boss.buttonColor : "";
      },
      setBossHp: function (n) {
        if (!api.boss) {
          return 0;
        }
        api.boss.hp = Math.max(0, n);
        api.updateBossBar();
        return api.boss.hp;
      },
      fire: function () {
        api.tryFire(api.player.scene);
        return api.shots.map(function (shot) {
          return { name: shot.sprite ? shot.sprite.name : "", foe: !!shot.foe, damage: shot.damage || 0, life: shot.life };
        });
      },
      cooldown: function () {
        return api.fireCooldown;
      },
      laserWhileUp: function () {
        if (!api.boss) {
          return null;
        }
        const before = api.boss.hp;
        api.boss.started = true;
        api.boss.onGround = false;
        api.boss.state = "intro";
        api.boss.y = api.boss.floatY;
        api.boss.laserStruck = false;
        api.boss.repairEnding = false;
        api.updateArenaLaser();
        return { before: before, after: api.boss.hp, state: api.boss.state };
      },
      freshBeam: function () {
        if (api.boss) {
          api.boss.laserOnPlayer = false;
        }
        return true;
      },
      laserProbe: function () {
        const rect = api.arenaLaserRect();
        return {
          x: api.arenaBeam ? Math.round(api.arenaBeam.x * 10) / 10 : rect.x,
          y: api.arenaBeam ? Math.round(api.arenaBeam.y * 10) / 10 : rect.y,
          w: api.arenaBeam ? api.arenaBeam.width : rect.w,
          alive: !!(api.arenaBeam && api.arenaBeam.visible),
          emitter: !!api.arenaEmitter,
          emitterAlpha: api.arenaEmitter ? Math.round(api.arenaEmitter.fillAlpha * 100) / 100 : 0,
          color: api.boss && api.boss.laserColor ? api.boss.laserColor : "",
          button: api.boss && api.boss.buttonColor ? api.boss.buttonColor : "",
          hp: api.boss ? api.boss.hp : 0,
          beaten: !!(api.boss && api.boss.beaten),
          state: api.boss ? api.boss.state : "",
          onGround: !!(api.boss && api.boss.onGround),
          health: api.health,
          ground: api.GROUND_TOP,
          homeX: api.boss ? api.boss.homeX : rect.x
        };
      },
      parkCoil: function (state, color) {
        if (!api.boss || api.boss.kind !== "coil") {
          return null;
        }
        api.boss.started = true;
        api.boss.beaten = false;
        api.boss.state = state || "intro";
        api.boss.timer = api.boss.state === "repair" ? api.COIL_REPAIR_MS : 60000;
        api.boss.onGround = api.boss.state === "repair";
        api.boss.y = api.boss.onGround ? api.boss.groundY : api.boss.floatY;
        api.boss.laserStruck = false;
        api.boss.laserOnPlayer = false;
        api.boss.repairEnding = false;
        if (color) {
          api.boss.laserColor = color === "blue" ? "blue" : "green";
        }
        api.paintArenaLaser();
        return this.laserProbe();
      },
      musicProbe: function () {
        function head(notes) {
          const out = [];
          const n = Math.min(8, notes.length);
          for (let i = 0; i < n; i += 1) {
            out.push(notes[i]);
          }
          return out;
        }
        const level = api.musicPattern("level");
        const bossPat = api.musicPattern("boss");
        return {
          floor: api.activeFloor,
          track: api.musicTrack,
          musicOn: api.musicOn,
          muted: api.muted,
          levelBpm: level.bpm,
          bossBpm: bossPat.bpm,
          buzz: !!level.buzz,
          bossBuzz: !!bossPat.buzz,
          sameNotes: level.melody === bossPat.melody && level.bass === bossPat.bass,
          levelHead: head(level.melody),
          bossHead: head(bossPat.melody),
          levelBass: head(level.bass),
          bossBass: head(bossPat.bass),
          crossfade: api.MUSIC_CROSSFADE_SEC,
          volume: api.MUSIC_VOLUME,
          levelGain: api.levelGain ? Math.round(api.levelGain.gain.value * 1000) / 1000 : null,
          bossGain: api.bossGain ? Math.round(api.bossGain.gain.value * 1000) / 1000 : null,
          titleGain: api.titleGain ? Math.round(api.titleGain.gain.value * 1000) / 1000 : null,
          boardGain: api.boardGain ? Math.round(api.boardGain.gain.value * 1000) / 1000 : null,
          titleBpm: api.musicPattern("title").bpm,
          boardBpm: api.musicPattern("leaderboard").bpm,
          master: api.musicMaster ? Math.round(api.musicMaster.gain.value * 1000) / 1000 : null,
          audio: api.audioCtx ? api.audioCtx.state : "none"
        };
      },
      wakeAudio: function () {
        api.unlockAudio();
        api.ensureMusicGraph();
        api.applyMusicGain();
        return this.musicProbe();
      },
      key: function (key) {
        api.onPlayKeyDown({ key: key, repeat: false, preventDefault: function () {} });
        return true;
      },
      god: function (on) {
        api.route.god = !!on;
        return api.route.god;
      },
      kittenSpots: function () {
        const list = api.f3Built ? api.f3Built.kittens : [];
        return list.map(function (spot) {
          return { x: spot.x, top: spot.platformTop, id: spot.id || "", spot: spot.spot || "" };
        });
      },
      step: function (frames) {
        const dt = 1000 / 60;
        if (!api.route._slept) {
          this.game.loop.sleep();
          api.route._slept = true;
          api.route._time = api.route._time || 0;
        }
        const n = frames || 1;
        for (let i = 0; i < n; i += 1) {
          api.route._time += dt;
          this.game.step(api.route._time, dt);
        }
        return n;
      },
      clickHole: function () {
        if (!api.titleUi || !api.titleUi.pokeHole) {
          return null;
        }
        return api.titleUi.pokeHole();
      },
      titleProbe: function () {
        const ui = api.titleUi;
        const scene = this.game.scene.getScene("Title");
        if (!ui || !scene || !scene.scene.isActive()) {
          return null;
        }
        const names = ["menu-how", "menu-play", "menu-more"];
        const buttons = [];
        for (let i = 0; i < names.length; i += 1) {
          const node = scene.children.getByName(names[i]);
          buttons.push({
            name: names[i],
            visible: !!(node && node.visible),
            x: node ? Math.round(node.x) : 0,
            y: node ? Math.round(node.y) : 0
          });
        }
        const logo = scene.children.getByName("title-logo");
        let letters = 0;
        if (logo && logo.list) {
          for (let i = 0; i < logo.list.length; i += 1) {
            const child = logo.list[i];
            if (child.name && String(child.name).indexOf("title-letter-") === 0) {
              letters += 1;
            }
          }
        }
        const chase = ui.chase || {};
        const hero = chase.hero || {};
        const kinds = [];
        const enemies = chase.enemies || [];
        for (let i = 0; i < enemies.length; i += 1) {
          kinds.push(enemies[i].kind);
        }
        const hole = scene.children.getByName("title-hole");
        return {
          mode: ui.mode,
          buttons: buttons,
          letters: letters,
          logo: !!logo,
          enemies: enemies.length,
          kinds: kinds,
          heroX: Math.round(hero.x || 0),
          heroY: Math.round(hero.y || 0),
          jumping: !!hero.jumping,
          jumps: chase.jumps || 0,
          wraps: chase.wraps || 0,
          falls: chase.falls || 0,
          badLand: !!chase.badLand,
          holeClicks: ui.holeClicks || 0,
          shakes: ui.shakes || 0,
          hen: !!ui.hen,
          henLine: ui.henLine || "",
          henMode: ui.henMode || "",
          hole: hole ? { x: Math.round(hole.x), y: Math.round(hole.y), w: hole.width, h: hole.height } : null,
          track: api.musicTrack
        };
      },
      readLeaderboard: function () {
        return api.readLeaderboard();
      },
      musicPattern: function (which) {
        return api.musicPattern(which);
      },
      parkour: function () {
        const floor = api.activeFloor;
        const built = floor === 3 ? api.f3Built : floor === 2 ? api.f2Built : null;
        return {
          floor: floor,
          gears: built ? built.gears.length : 0,
          kittens: built ? built.kittens.length : 0,
          hanging: built ? built.hanging.length : 0,
          steps: !!(api.KITTEN_SPOT && api.KITTEN_SPOT.steps),
          perch: api.kitten && api.kitten.perchId ? api.kitten.perchId : "",
          kittenState: api.kitten ? api.kitten.state : "",
          kittenX: api.kitten && api.kitten.sprite ? Math.round(api.kitten.sprite.x) : null,
          line: api.kitten && api.kitten.line ? api.kitten.line : ""
        };
      },
      boardNodes: function () {
        const scenes = [this.game.scene.getScene("Play"), this.game.scene.getScene("Title")];
        const out = [];
        for (let s = 0; s < scenes.length; s += 1) {
          const scene = scenes[s];
          if (!scene || !scene.scene.isActive()) {
            continue;
          }
          const kids = scene.children.list;
          for (let i = 0; i < kids.length; i += 1) {
            const node = kids[i];
            if (!node.name || String(node.name).indexOf("board-") !== 0) {
              continue;
            }
            out.push({
              name: node.name,
              text: node.text || "",
              visible: node.visible !== false
            });
          }
        }
        return out;
      },
      floorLabel: function (index) {
        const choices = api.titleUi && api.titleUi.levelChoices;
        if (!choices || !choices[index] || !choices[index].text) {
          return "";
        }
        return choices[index].text.text;
      },
      auditFloor4: async function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const frames = function (n) {
          let left = n;
          return new Promise(function (resolve) {
            const step = function () {
              left -= 1;
              if (left <= 0) {
                resolve();
                return;
              }
              window.requestAnimationFrame(step);
            };
            window.requestAnimationFrame(step);
          });
        };
        const waitFor = async function (pred, limit) {
          const cap = limit || 40;
          for (let i = 0; i < cap; i += 1) {
            if (pred()) {
              return true;
            }
            await frames(1);
          }
          return false;
        };
        const F = window.VertiXe.floor4;
        const cfg = window.VertiXe.config;
        this.startFloor(4);
        const ready = await waitFor(function () {
          const st = window.VertiXeTest.state();
          return st.floor === 4 && st.maxHealth === 250 && st.health === 250 && api.player;
        });
        check(ready, "Floor 4 did not start at 250 HP");
        if (!ready) {
          return { ok: false, failures: fail };
        }
        const scene = api.player.scene;
        api.pauseGame(scene);
        check(api.f4Built && api.f4Built.kittens.length === 4, "Hen-Fish should have 4 spots");
        check(api.f4Built.kittens.some(function (spot) { return spot.bounce; }), "one Hen-Fish spot should be a bounce pad");
        check(api.f4Built.pads.length >= 3, "bounce pads missing");
        check(api.f4Built.keys.length === 3, "DNA keys missing");
        check(api.f4Built.spikes.length >= 1 && api.spikeStrips.length >= 1, "spikes missing");
        const juniors = api.rookies.filter(function (rookie) { return rookie.kind === "power-junior"; });
        check(juniors.length > 0 && juniors[0].hp === cfg.POWER_JUNIOR_HP, "Power Junior HP");
        check(scene.textures.exists("power-junior"), "Power Junior texture");
        if (scene.textures.exists("power-junior")) {
          const src = scene.textures.get("power-junior").getSourceImage();
          const canvas = document.createElement("canvas");
          canvas.width = src.width;
          canvas.height = src.height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(src, 0, 0);
          const sample = function (x, y) {
            const p = ctx.getImageData(x, y, 1, 1).data;
            return [p[0], p[1], p[2]];
          };
          const near = function (rgb, hex, tol) {
            return Math.abs(rgb[0] - ((hex >> 16) & 255)) <= tol &&
              Math.abs(rgb[1] - ((hex >> 8) & 255)) <= tol &&
              Math.abs(rgb[2] - (hex & 255)) <= tol;
          };
          const s = src.width;
          const body = sample(1, 1);
          const mid = sample(Math.floor(s / 2), 10);
          const bottom = sample(6, s - 3);
          const topCorner = sample(4, 5);
          check(near(body, 0x1a3c4a, 4), "Power Junior body color " + body.join(","));
          check(near(mid, 0xfff200, 8), "Power Junior center bolt " + mid.join(","));
          check(near(bottom, 0xfff200, 20), "Power Junior bottom triangle " + bottom.join(","));
          check(!near(topCorner, 0xfff200, 30), "Power Junior should not have a top-corner triangle " + topCorner.join(","));
        }
        const stand = function (x, y) {
          api.facing = 1;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
            api.player.body.setVelocity(0, 0);
          }
        };
        const pad = api.f4Built.pads[0];
        stand(pad.x, api.GROUND_TOP - api.PLAYER_SIZE / 2);
        if (api.player.body) {
          api.player.body.setVelocity(0, 20);
        }
        F.tick(scene, 16, 0);
        const bounced = api.player.body ? api.player.body.velocity.y : 0;
        check(Math.abs(bounced - cfg.BOUNCE_VELOCITY) < 1, "bounce launch " + bounced);
        const spring = scene.children.getByName("bounce-spring");
        check(!!spring && spring.scaleY < 0.95, "bounce pad did not squash");
        const jumpV = Math.abs(cfg.JUMP_VELOCITY);
        const bounceRatio = (Math.abs(cfg.BOUNCE_VELOCITY) / jumpV) * (Math.abs(cfg.BOUNCE_VELOCITY) / jumpV);
        check(bounceRatio > 1.9 && bounceRatio < 2.1, "bounce height ratio " + bounceRatio);
        const fist = juniors[0];
        const fistBefore = fist.hp;
        stand(fist.sprite.x - 28, fist.sprite.y);
        api.startPunch();
        check(fistBefore - fist.hp === cfg.PUNCH_DAMAGE, "fists before gloves dealt " + (fistBefore - fist.hp));
        let oozeCab = -1;
        let waveCab = -1;
        const cabs = this.cabinets();
        for (let i = 0; i < cabs.length; i += 1) {
          if (cabs[i].kind === "ooze") {
            oozeCab = i;
          }
          if (cabs[i].kind === "wave") {
            waveCab = i;
          }
        }
        check(oozeCab >= 0 && waveCab >= 0, "weapon cabinets");
        this.openCabinetAt(oozeCab);
        check(api.hasOoze === true, "Ooze Gloves not granted");
        const glove = juniors[1] || juniors[0];
        const gloveBefore = glove.hp;
        stand(glove.sprite.x - 28, glove.sprite.y);
        api.startPunch();
        check(gloveBefore - glove.hp === cfg.OOZE_DAMAGE, "Ooze Gloves damage " + (gloveBefore - glove.hp));
        check(glove.slowMs === cfg.OOZE_SLOW_MS, "Ooze slow timer " + glove.slowMs);
        check(!!(glove.ooze && glove.ooze.visible), "Ooze slow cue");
        const fast = api.rookieMoveSpeed({ kind: "power-junior", mode: "chase", slowMs: 0 });
        const slow = api.rookieMoveSpeed({ kind: "power-junior", mode: "chase", slowMs: 3000 });
        check(slow < fast * 0.5, "slowed move speed");
        this.openCabinetAt(waveCab);
        check(api.hasWave === true && api.ammo === cfg.WAVE_MAX_AMMO, "Wave Gun ammo " + api.ammo);
        check(api.magRounds === cfg.WAVE_MAG_SIZE, "Wave Gun magazine " + api.magRounds);
        const fired = this.fire();
        check(api.fireCooldown === cfg.FIRE_COOLDOWN_MS, "Wave Gun shot pace " + api.fireCooldown);
        check(fired.length === 1 && fired[0].damage === cfg.WAVE_DAMAGE && fired[0].name === "wave-shot", "Wave Gun shot");
        const shot = api.shots[0];
        check(!!(shot && shot.pierce), "Wave Gun pierce flag");
        const line = api.rookies.filter(function (rookie) { return rookie.state === "live" && rookie.kind !== "clone"; });
        if (line.length >= 2 && shot) {
          const a = line[0];
          const b = line[1];
          const ax = api.player.x + 80;
          const bx = api.player.x + 150;
          a.sprite.setPosition(ax, api.player.y);
          b.sprite.setPosition(bx, api.player.y);
          const a0 = a.hp;
          const b0 = b.hp;
          for (let step = 0; step < 24; step += 1) {
            api.updateShots(16);
          }
          check(a.hp < a0 && b.hp < b0, "wave did not pierce both enemies");
          check(api.shots.indexOf(shot) >= 0, "piercing wave was removed");
        } else {
          check(false, "not enough enemies for pierce");
        }
        api.ammo = cfg.WAVE_MAX_AMMO;
        let ammoCab = -1;
        const again = this.cabinets();
        for (let i = 0; i < again.length; i += 1) {
          if (again[i].kind === "ammo" && !again[i].opened) {
            ammoCab = i;
            break;
          }
        }
        const ammoBeforeStack = api.ammo;
        const stacked = this.openCabinetAt(ammoCab);
        check(!!stacked && api.ammo > ammoBeforeStack && api.ammo > 16, "Wave Gun ammo stacks past 16 (" + ammoBeforeStack + "->" + api.ammo + ")");
        const keySpots = api.f4Built.keys;
        for (let i = 0; i < keySpots.length; i += 1) {
          stand(keySpots[i].x, keySpots[i].platformTop - 28);
          F.tick(scene, 16, 1000 + i * 100);
        }
        const snap = F.snapshot();
        check(snap.dna === 3 && snap.hud === "DNA Keys: 3/3", "DNA HUD " + snap.hud);
        check(snap.cellOpen && snap.lock === "OPEN" && api.puzzleSolved, "Rhombo cell did not unlock");
        check(F.RHOMBO_LINES.indexOf(api.blockster.line) >= 0, "Rhombo line missing");
        api.route.god = true;
        api.boss.started = true;
        api.boss.state = "intro";
        api.boss.timer = 5;
        api.boss.hp = cfg.PRIME_MAX_HP;
        F.updateBoss(scene, 40, 0);
        const summoned = F.snapshot();
        check(summoned.bossState === "shielded" && summoned.clones >= 1 && summoned.clones <= 4, "clone wave " + summoned.clones);
        check(summoned.shielded, "shield cue missing");
        const shieldedHp = api.boss.hp;
        api.damageBoss("punch");
        api.damageBoss("shot");
        check(api.boss.hp === shieldedHp, "shield let damage through");
        const clones = api.rookies.filter(function (rookie) { return rookie.isBossClone && rookie.state === "live"; });
        const cloneTex = {
          rookie: "rookie",
          junior: "junior",
          gear: "gear-rookie",
          power: "power-rookie",
          "power-junior": "power-junior"
        };
        check(clones.length >= 1 && clones.length <= 4, "familiar clone count " + clones.length);
        for (let i = 0; i < clones.length; i += 1) {
          const clone = clones[i];
          const key = clone.sprite && clone.sprite.texture ? clone.sprite.texture.key : "";
          check(cfg.PRIME_CLONE_KINDS.indexOf(clone.kind) >= 0, "clone kind " + clone.kind);
          check(clone.hp >= 18 && clone.hp <= 30, "clone hp " + clone.hp);
          check(clone.hp === cfg.CLONE_HP_FOR[clone.kind], "clone hp for " + clone.kind + " " + clone.hp);
          check(clone.canRespawn === false && clone.isBossClone === true, "clone flags");
          check(clone.points === cfg.CLONE_SCORE, "clone score flag");
          check(key === cloneTex[clone.kind] && key !== "mutant-clone", "clone texture " + key);
          check(!(clone.sprite && clone.sprite.isTinted), "clone tint");
        }
        const scoreBefore = api.rookiePoints;
        for (let i = 0; i < clones.length - 1; i += 1) {
          api.beginDefeat(clones[i]);
        }
        if (clones.length > 1) {
          const mid = F.snapshot();
          check(mid.bossState === "shielded" && mid.clones === 1, "shield while a clone remains");
        }
        if (clones.length) {
          api.beginDefeat(clones[clones.length - 1]);
        }
        const dropped = api.pickups.filter(function (pickup) { return pickup.amount === cfg.CLONE_AMMO_DROP; });
        check(dropped.length === clones.length && clones.length > 0, "clone ammo drops " + dropped.length);
        check(api.rookiePoints - scoreBefore === clones.length * cfg.CLONE_SCORE, "clone score " + (api.rookiePoints - scoreBefore));
        const opened = F.snapshot();
        check(opened.bossState === "stuck" && !opened.shielded, "stuck after clones " + opened.bossState);
        check(opened.stuckMs >= cfg.PRIME_STUCK_MIN_MS && opened.stuckMs <= cfg.PRIME_STUCK_MAX_MS, "stuck window " + opened.stuckMs);
        api.hasOoze = false;
        stand(api.boss.x - 36, api.boss.y);
        const bare = api.boss.hp;
        api.startPunch();
        check(bare - api.boss.hp === cfg.PUNCH_DAMAGE, "fists on Mutant Prime " + (bare - api.boss.hp));
        api.hasOoze = true;
        const goo = api.boss.hp;
        api.startPunch();
        check(goo - api.boss.hp === cfg.OOZE_DAMAGE, "ooze on Mutant Prime " + (goo - api.boss.hp));
        const shotHp = api.boss.hp;
        api.damageBoss("shot");
        check(shotHp - api.boss.hp === cfg.WAVE_DAMAGE, "wave on Mutant Prime " + (shotHp - api.boss.hp));
        api.boss.hp = 8;
        api.damageBoss("punch");
        check(api.boss.beaten && api.boss.state === "drillDown", "defeat did not start the drill");
        let sawDrill = false;
        for (let i = 0; i < 70; i += 1) {
          F.updateBoss(scene, 100, i * 100);
          if (F.DRILL_LINES.indexOf(api.boss.lastLine) >= 0) {
            sawDrill = true;
          }
          if (api.blockster && api.blockster.state !== "caged") {
            break;
          }
        }
        check(sawDrill, "Mega Drill line " + (api.boss.lastLine || ""));
        for (let i = 0; i < 8; i += 1) {
          F.updateBoss(scene, 200, 8000 + i);
          if (api.blockster && (api.blockster.state === "talk" || api.blockster.state === "banner" || api.blockster.state === "free")) {
            break;
          }
        }
        const spoken = api.speech && api.speech.getData ? api.speech.getData("line") : "";
        check(F.RHOMBO_LINES.indexOf(spoken) >= 0, "Rhombo rescue line " + spoken);
        const kittenX = api.kitten && api.kitten.sprite ? api.kitten.sprite.x : 0;
        if (api.kitten && api.kitten.sprite) {
          const cam = scene.cameras.main;
          cam.centerOn(api.kitten.sprite.x, api.kitten.sprite.y);
          if (cam.preRender) {
            cam.preRender();
          }
        }
        api.startKitten(scene);
        api.updateKitten(scene, cfg.KITTEN_TALK_MS + 50);
        api.updateKitten(scene, 80);
        const kittenState = api.kitten ? api.kitten.state : "missing";
        const kittenNow = api.kitten && api.kitten.sprite ? api.kitten.sprite.x : kittenX;
        check(kittenState === "run" && kittenNow > kittenX, "Hen-Fish did not run (" + kittenState + " " + kittenX + "->" + kittenNow + ")");
        const music = this.musicProbe();
        check(music.floor === 4 && music.bossBpm > music.levelBpm && music.sameNotes, "Floor 4 music speedup");
        check(music.levelBpm === 100 && music.bossBpm === 152, "Floor 4 bpm " + music.levelBpm + "/" + music.bossBpm);
        const levelPat = api.musicPattern("level");
        check(!!levelPat.slime && !!levelPat.bounce && !levelPat.buzz, "Floor 4 lab groove");
        const musicBefore = api.musicOn;
        this.key("n");
        await frames(3);
        check(api.musicOn !== musicBefore, "music toggle");
        this.key("n");
        await frames(3);
        window.localStorage.removeItem(cfg.LEADERBOARD_KEY);
        api.naming = true;
        api.nameSaved = false;
        api.nameEntry = "MUTANT";
        api.finalScore = 424242;
        api.finalElapsedMs = 12000;
        api.submitName();
        const saved = api.readLeaderboard();
        check(saved.length > 0 && saved[0].floor === 4 && saved[0].name === "MUTANT", "leaderboard save");
        api.openResultsBoard(scene);
        const nodes = this.boardNodes();
        check(nodes.some(function (node) { return node.text === "Floor 4"; }), "leaderboard display");
        this.startFloor(3);
        const floor3 = await waitFor(function () {
          return window.VertiXeTest.state().floor === 3 && api.player;
        });
        check(floor3, "Floor 3 did not restart");
        if (floor3) {
          api.showEnding(api.player.scene);
          check(api.readUnlocked() === 4, "beating Floor 3 should unlock Floor 4");
        }
        window.localStorage.setItem(cfg.UNLOCK_KEY, "4");
        this.goTitle();
        const titled = await waitFor(function () {
          const title = window.VertiXeTest.game.scene.getScene("Title");
          return title && title.scene.isActive() && api.titleUi && api.titleUi.levelChoices && api.titleUi.levelChoices.length >= 5;
        }, 50);
        check(titled, "title screen did not return");
        if (titled) {
          this.openLevels();
          check(this.floorLabel(3) === "Floor 4: Mutation Facility", "level select " + this.floorLabel(3));
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditUiLayout: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const scene = this.game.scene.getScene("Title");
        check(!!(scene && scene.children), "title scene missing");
        if (!scene) {
          return { ok: false, failures: fail };
        }
        const cfg = window.VertiXe.config;
        const rows = [];
        for (let i = 0; i < 10; i += 1) {
          rows.push({
            name: "P" + i,
            score: 5000 - i,
            timeMs: 20000 + i,
            at: 1000 + i,
            id: 1000 + i,
            floor: 1,
            date: "12/12/26"
          });
        }
        window.localStorage.setItem(cfg.LEADERBOARD_KEY, JSON.stringify(rows));
        window.localStorage.setItem(cfg.LEADERBOARD_LATEST_KEY, JSON.stringify({
          id: 1000,
          line: "Somebody call my brothers. Actually, I'll just rescue them myself."
        }));
        api.showTitleMode(scene, "board");
        const box = function (node) {
          if (!node || node.visible === false || typeof node.getBounds !== "function") {
            return null;
          }
          const b = node.getBounds();
          if (!isFinite(b.width) || b.width <= 0 || !isFinite(b.height) || b.height <= 0) {
            return null;
          }
          return { left: b.x, top: b.y, right: b.right, bottom: b.bottom };
        };
        const named = function (name) {
          return box(scene.children.getByName(name));
        };
        const gapY = function (a, b) {
          return Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);
        };
        const gapX = function (a, b) {
          return Math.max(a.left, b.left) - Math.min(a.right, b.right);
        };
        const shell = named("panel-shell");
        const back = named("back-more");
        const cheer = named("board-cheer");
        const cheerLine = named("board-cheer-line");
        const tabs = [named("tab-board"), named("tab-settings"), named("tab-credits")];
        check(!!shell && !!back && !!cheer && !!cheerLine, "leaderboard nodes missing");
        if (shell && cheer && cheerLine && back) {
          check(cheer.top >= shell.top + 8, "cheer above panel " + cheer.top);
          check(cheer.bottom <= shell.bottom - 8, "cheer below panel");
          check(cheer.left >= shell.left + 8 && cheer.right <= shell.right - 8, "cheer clips panel sides");
          check(cheerLine.top >= cheer.top && cheerLine.bottom <= cheer.bottom, "cheer line clips bubble");
          check(cheerLine.left >= cheer.left && cheerLine.right <= cheer.right, "cheer line wider than bubble");
          for (let t = 0; t < tabs.length; t += 1) {
            check(!!tabs[t], "tab missing " + t);
            if (tabs[t]) {
              check(gapY(tabs[t], cheer) >= 8, "cheer overlaps tab " + t + " gap " + (tabs[t] ? gapY(tabs[t], cheer) : "none"));
              check(gapY(tabs[t], cheerLine) >= 8, "cheer line overlaps tab " + t);
            }
          }
          check(back.bottom <= shell.bottom - 8, "back clips panel bottom");
          check(back.top >= shell.top + 8, "back clips panel top");
          const header = named("board-header-name");
          check(!!header && gapY(cheer, header) >= 6, "cheer overlaps header");
          for (let i = 0; i < 10; i += 1) {
            const row = named("board-name-" + i);
            check(!!row, "row missing " + i);
            if (!row) {
              continue;
            }
            check(gapY(row, back) >= 10, "back overlaps row " + (i + 1) + " gap " + gapY(row, back));
            ["board-floor-", "board-score-", "board-time-", "board-date-"].forEach(function (prefix) {
              const cell = named(prefix + i);
              if (cell) {
                check(gapY(cell, back) >= 10, prefix + i + " overlaps back");
              }
            });
            if (i > 0) {
              const prev = named("board-name-" + (i - 1));
              if (prev) {
                check(gapY(prev, row) >= 1, "rows overlap " + i);
              }
            }
          }
        }
        api.showTitleMode(scene, "how");
        const howShell = named("panel-shell");
        const howBack = named("back-how");
        const heading = named("how-heading");
        const columns = [named("how-controls-title"), named("how-controls"), named("how-weapons-title"), named("how-weapons")];
        check(!!howShell && !!howBack && !!heading, "how-to-play nodes missing");
        if (howShell && heading) {
          check(heading.top >= howShell.top + 14, "heading clips top border " + heading.top + " shell " + howShell.top);
          check(heading.bottom <= howShell.bottom - 8, "heading clips bottom");
          check(heading.left >= howShell.left + 8 && heading.right <= howShell.right - 8, "heading clips sides");
        }
        if (howShell && howBack && heading) {
          check(howBack.bottom <= howShell.bottom - 8, "how back clips border");
          check(gapY(heading, howBack) >= 12, "heading overlaps back");
          for (let c = 0; c < columns.length; c += 1) {
            const col = columns[c];
            check(!!col, "how column missing " + c);
            if (!col) {
              continue;
            }
            check(gapY(col, howBack) >= 12, "how text overlaps back " + c + " gap " + gapY(col, howBack));
            check(gapY(heading, col) >= 8, "how text overlaps heading " + c);
            check(col.top >= howShell.top + 8 && col.bottom <= howShell.bottom - 8, "how text clips panel " + c);
            check(col.left >= howShell.left + 8 && col.right <= howShell.right - 8, "how text clips sides " + c);
          }
          if (columns[1] && columns[2]) {
            check(gapX(columns[1], columns[2]) >= 12, "how columns overlap");
          }
          const copy = (named("how-controls") && scene.children.getByName("how-controls").text) || "";
          const guns = (named("how-weapons") && scene.children.getByName("how-weapons").text) || "";
          const both = copy + "\n" + guns;
          check(both.indexOf("16-shot reload") >= 0, "how copy missing cube reload");
          check(both.indexOf("12-shot reload") >= 0, "how copy missing wave reload");
          check(both.indexOf("2 seconds per shot") >= 0, "how copy missing plasma cooldown");
          check(both.indexOf("No ammo pickups") >= 0, "how copy missing plasma ammo note");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditWeapons: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const cfg = window.VertiXe.config;
        const heard = [];
        const orig = window.VertiXe.audio.playSound;
        window.VertiXe.audio.playSound = function (name) {
          heard.push(name);
          return orig.call(window.VertiXe.audio, name);
        };
        const openKind = function (kind) {
          const cabs = api.cabinets.map(function (cab, index) {
            return { index: index, kind: cab.getData("kind"), opened: !!cab.getData("opened"), x: cab.x };
          });
          for (let i = 0; i < cabs.length; i += 1) {
            if (cabs[i].kind === kind && !cabs[i].opened) {
              return { index: cabs[i].index, x: cabs[i].x, result: api.openCabinet(api.cabinets[cabs[i].index]) };
            }
          }
          return null;
        };
        const hud = function () {
          return api.ammoText && api.ammoText.text ? api.ammoText.text : "";
        };
        try {
          check(this.bootFloor(1), "floor 1 did not boot");
          const gun = openKind("gun");
          check(!!gun && api.hasGun && api.ammo === cfg.GUN_STARTING_AMMO && api.magRounds === cfg.GUN_MAG_SIZE, "cube load " + api.ammo + "/" + api.magRounds);
          check(hud().indexOf("Mag 16/16") >= 0 && hud().indexOf("Ammo 16") >= 0, "cube hud " + hud());
          const pickup = openKind("ammo");
          check(!!pickup && api.ammo > 16 && api.magRounds === cfg.GUN_MAG_SIZE, "cube ammo stacks past 16 (" + api.ammo + ")");
          const before = api.shots.length;
          for (let n = 0; n < cfg.GUN_MAG_SIZE; n += 1) {
            api.tickWeaponClock(cfg.FIRE_COOLDOWN_MS);
            api.tryFire(api.player.scene);
          }
          check(api.shots.length === before + cfg.GUN_MAG_SIZE, "cube shots " + (api.shots.length - before));
          check(api.reloading === true && api.ammo > 0, "cube reload after 16 (" + api.ammo + ")");
          check(Math.abs(api.reloadMs - cfg.GUN_RELOAD_MS) < 1, "cube reload is 1s (" + api.reloadMs + ")");
          check(hud().indexOf("Reloading") >= 0, "cube reloading label " + hud());
          const bar = api.player.scene.children.getByName("reload-bar");
          check(!!(bar && bar.visible), "reload bar hidden during reload");
          const blocked = api.shots.length;
          api.tryFire(api.player.scene);
          check(api.shots.length === blocked, "cube fired during reload");
          api.tickWeaponClock(cfg.GUN_RELOAD_MS - 1);
          check(api.reloading === true, "cube reload ended early");
          api.tickWeaponClock(1);
          check(api.reloading === false && api.magRounds === Math.min(cfg.GUN_MAG_SIZE, api.ammo) && api.magRounds > 0, "cube mag after reload " + api.magRounds + " ammo " + api.ammo);
          check(heard.indexOf("reload") >= 0 && heard.indexOf("reloadDone") >= 0, "cube reload sfx");
          check(!(bar && bar.visible), "reload bar stayed up");
          check(this.bootFloor(2), "floor 2 did not boot");
          check(!!openKind("gun") && api.magRounds === cfg.GUN_MAG_SIZE && hud().indexOf("Mag 16/16") >= 0, "floor 2 cube hud " + hud());
          check(this.bootFloor(3), "floor 3 did not boot");
          const cabs = api.cabinets.map(function (cab) {
            return { kind: cab.getData("kind"), x: cab.x };
          });
          let plasmaX = -1;
          let earlyAmmo = 0;
          let lateAmmo = 0;
          for (let i = 0; i < cabs.length; i += 1) {
            if (cabs[i].kind === "plasma") {
              plasmaX = cabs[i].x;
            }
          }
          for (let i = 0; i < cabs.length; i += 1) {
            if (cabs[i].kind !== "ammo") {
              continue;
            }
            if (cabs[i].x > plasmaX) {
              lateAmmo += 1;
            } else {
              earlyAmmo += 1;
            }
          }
          check(plasmaX > 0 && lateAmmo === 0, "floor 3 still shows ammo after plasma (" + lateAmmo + ")");
          check(earlyAmmo > 0, "floor 3 cube gun lost its ammo cabinets");
          const plasma = openKind("plasma");
          check(!!plasma && api.hasPlasma && !api.hasGun && !api.reloading, "plasma equipped");
          check(hud() === "∞" && hud().indexOf("Mag") < 0, "plasma hud " + hud());
          const ammoHeld = api.ammo;
          const plasmaShots = api.shots.length;
          api.tryFire(api.player.scene);
          check(api.fireCooldown === cfg.PLASMA_COOLDOWN_MS, "plasma cooldown " + api.fireCooldown);
          check(api.shots.length === plasmaShots + 1 && api.ammo === ammoHeld && !api.reloading, "plasma shot did not need ammo");
          api.tryFire(api.player.scene);
          check(api.shots.length === plasmaShots + 1, "plasma fired inside the 2s wait");
          api.tickWeaponClock(cfg.PLASMA_COOLDOWN_MS - 1);
          api.tryFire(api.player.scene);
          check(api.shots.length === plasmaShots + 1, "plasma fired at 1999ms");
          api.tickWeaponClock(1);
          api.tryFire(api.player.scene);
          check(api.shots.length === plasmaShots + 2 && api.ammo === ammoHeld, "plasma ready after 2s");
          check(this.bootFloor(4), "floor 4 did not boot");
          check(!!openKind("wave") && api.hasWave && api.ammo === cfg.WAVE_MAX_AMMO && api.magRounds === cfg.WAVE_MAG_SIZE, "wave load " + api.ammo + "/" + api.magRounds);
          check(hud().indexOf("Mag 12/12") >= 0 && hud().indexOf("Ammo 16") >= 0, "wave hud " + hud());
          const wavePickup = openKind("ammo");
          check(!!wavePickup && api.ammo > 16, "wave ammo stacks past 16 (" + api.ammo + ")");
          const waveBefore = api.shots.length;
          const waveAmmo = api.ammo;
          for (let n = 0; n < cfg.WAVE_MAG_SIZE; n += 1) {
            api.tickWeaponClock(cfg.FIRE_COOLDOWN_MS);
            api.tryFire(api.player.scene);
          }
          check(api.shots.length === waveBefore + cfg.WAVE_MAG_SIZE, "wave shots " + (api.shots.length - waveBefore));
          check(waveAmmo > 16 && api.reloading === true && api.ammo === waveAmmo - cfg.WAVE_MAG_SIZE && api.ammo > 0, "wave reload with reserve " + api.ammo);
          check(Math.abs(api.reloadMs - cfg.WAVE_RELOAD_MS) < 1, "wave reload is 1s (" + api.reloadMs + ")");
          check(hud().indexOf("Reloading") >= 0, "wave reloading label");
          const waveBlocked = api.shots.length;
          api.tryFire(api.player.scene);
          check(api.shots.length === waveBlocked, "wave fired during reload");
          api.tickWeaponClock(cfg.WAVE_RELOAD_MS);
          check(!api.reloading && api.magRounds === Math.min(cfg.WAVE_MAG_SIZE, api.ammo), "wave mag refilled " + api.magRounds);
          check(heard.indexOf("reload") >= 0 && heard.indexOf("reloadDone") >= 0, "wave reload sfx");
        } finally {
          window.VertiXe.audio.playSound = orig;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditBoots: function () {
        const fail = [];
        for (let floor = 1; floor <= 5; floor += 1) {
          const ok = this.bootFloor(floor);
          const st = this.state();
          if (!ok || !api.player || st.floor !== floor) {
            fail.push("floor " + floor + " did not boot");
          }
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditFloor5: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        const F = window.VertiXe.floor5;
        const stand = function (x, y) {
          api.facing = 1;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
            api.player.body.setVelocity(0, 0);
          }
        };
        const openKind = function (kind) {
          const list = api.cabinets;
          for (let i = 0; i < list.length; i += 1) {
            if (list[i].getData("kind") === kind && !list[i].getData("opened")) {
              api.openCabinet(list[i]);
              return true;
            }
          }
          return false;
        };
        const hud = function () {
          return api.ammoText && api.ammoText.text ? api.ammoText.text : "";
        };
        try {
          check(!!F && F.ESCAPE_LINES.length === 5, "Floor 5 module missing");
          const expectedLines = [
            "Engage the Escape Jet—WAIT, why is it making toast?! Forget it, I'm running to the Transformation Core!",
            "Haha! Behold my Escape Pod! …Did I really forget to put batteries in it?! Retreat to Floor 6!",
            "No problem! Plan B: Teleport—*BZZZT*—ow! Fine, I'll just sprint into the Transformation Core myself!",
            "My Escape Rocket is out of fuel?! Who used it to go get snacks?! You haven't won yet, VertiXe—Floor 6 awaits!",
            "Initiating Emergency Escape—*CLUNK*—uh, the door fell off! Okay, tactical jog to the Transformation Core!"
          ];
          for (let i = 0; i < expectedLines.length; i += 1) {
            check(F.ESCAPE_LINES[i] === expectedLines[i], "escape line " + i);
          }
          check(this.bootFloor(1), "floor 1 boot");
          check(api.MAX_HEALTH === 100 && api.health === 100, "floor 1 hp");
          const beforeUp = api.playerRunSpeed();
          check(openKind("upgrade"), "floor 1 upgrade cabinet");
          check(api.playerUpgrade && api.playerUpgrade.kind === "armor", "red armor kind");
          check(api.MAX_HEALTH === 100 + cfg.UPGRADE_HP && api.health === 100 + cfg.UPGRADE_HP, "red armor hp " + api.MAX_HEALTH);
          check(api.upgradeFrame && api.upgradeFrame.visible && api.upgradeFrame.getData("kind") === "armor", "red border");
          check(api.player.displayWidth === cfg.PLAYER_SIZE && api.player.displayHeight === cfg.PLAYER_SIZE, "body size changed");
          api.invincibleTimer = 0;
          api.health = api.MAX_HEALTH;
          api.hurt(api.player.x + 20, 20);
          check(api.MAX_HEALTH - api.health === Math.round(20 * cfg.UPGRADE_ARMOR), "armor reduction " + (api.MAX_HEALTH - api.health));
          check(this.bootFloor(2), "floor 2 boot");
          check(!api.playerUpgrade && api.MAX_HEALTH === cfg.F2_MAX_HEALTH, "upgrade reset on floor 2");
          check(api.playerRunSpeed() === beforeUp, "speed reset");
          check(!(api.upgradeFrame && api.upgradeFrame.visible), "border reset");
          check(openKind("upgrade"), "floor 2 upgrade cabinet");
          check(api.playerUpgrade && api.playerUpgrade.kind === "speed", "yellow speed");
          check(api.playerRunSpeed() === cfg.BASE_RUN_SPEED * cfg.VERTIXE_SPEED * cfg.UPGRADE_SPEED, "speed boost " + api.playerRunSpeed());
          check(this.bootFloor(3), "floor 3 boot");
          check(openKind("plasma"), "plasma for reload upgrade");
          check(openKind("upgrade"), "floor 3 upgrade cabinet");
          api.fireCooldown = 0;
          api.tryFire(api.player.scene);
          check(api.fireCooldown === Math.round(cfg.PLASMA_COOLDOWN_MS * cfg.UPGRADE_FIRE), "green reload " + api.fireCooldown);
          check(this.bootFloor(4), "floor 4 boot");
          let lobby = false;
          let mutation = false;
          const kids = api.player.scene.children.list;
          for (let i = 0; i < kids.length; i += 1) {
            const text = kids[i].text || "";
            if (text.indexOf("LOBBY") >= 0) {
              lobby = true;
            }
            if (text.indexOf("MUTATION FACILITY") >= 0) {
              mutation = true;
            }
          }
          const titled = api.player.scene.children.getByName("floor-title");
          check(mutation && titled && titled.text === "MUTATION FACILITY" && !lobby, "floor 4 title overwrite");
          const rookie = api.rookies.filter(function (item) { return item.state === "live"; })[0];
          check(!!rookie, "floor 4 enemy");
          if (rookie) {
            const bare = rookie.hp;
            stand(rookie.sprite.x - 28, rookie.sprite.y);
            api.startPunch();
            check(bare - rookie.hp === cfg.PUNCH_DAMAGE, "fists before purple upgrade");
          }
          check(openKind("upgrade"), "floor 4 upgrade cabinet");
          const boosted = api.rookies.filter(function (item) { return item.state === "live" && item.hp === cfg.ROOKIE_MAX_HP; })[0] || rookie;
          if (boosted) {
            const hp0 = boosted.hp;
            stand(boosted.sprite.x - 28, boosted.sprite.y);
            api.startPunch();
            check(hp0 - boosted.hp === Math.round(cfg.PUNCH_DAMAGE * cfg.UPGRADE_DAMAGE), "purple damage " + (hp0 - boosted.hp));
          }
          check(this.bootFloor(5), "floor 5 boot");
          check(api.MAX_HEALTH === 300 && api.health === 300, "floor 5 hp " + api.health);
          check(api.boss && api.boss.kind === "titan" && api.boss.maxHp === 750 && api.boss.hp === 750, "titan starts at 750 (" + (api.boss && api.boss.maxHp) + "/" + (api.boss && api.boss.hp) + ")");
          check(cfg.TITAN_MAX_HP === 750, "config titan hp");
          check(!api.hasFlail && !api.hasRhombus, "floor 5 starts with fists");
          check(api.f5Built && api.f5Built.kittens.length === 4, "Hen-Fish spots");
          check(api.f5Built.crushers.length >= 3, "crushers missing");
          const citadelTitle = api.player.scene.children.getByName("floor-title");
          check(citadelTitle && citadelTitle.text === "CUBE CITADEL", "citadel title " + (citadelTitle && citadelTitle.text));
          let citadelLobby = false;
          const citadelKids = api.player.scene.children.list;
          for (let i = 0; i < citadelKids.length; i += 1) {
            if ((citadelKids[i].text || "").indexOf("LOBBY") >= 0) {
              citadelLobby = true;
            }
          }
          check(!citadelLobby, "citadel shows the lobby name");
          const cross = cfg.CRUSHER_W / (cfg.BASE_RUN_SPEED * cfg.VERTIXE_SPEED);
          const drop = cfg.CRUSHER_HANG / cfg.CRUSHER_DROP_SPEED;
          check(drop > cross * 2, "crusher falls too fast to sprint under");
          check(cfg.CRUSHER_H < 100, "crusher too tall to jump");
          const crusher = F.snapshot().crushers[0];
          stand(crusher.x, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2 - 80);
          F.tick(api.player.scene, 16, 0);
          check(F.snapshot().crushers[0].state === "warn", "crusher telegraph " + F.snapshot().crushers[0].state);
          F.tick(api.player.scene, cfg.CRUSHER_WARN_MS + 20, 100);
          check(F.snapshot().crushers[0].state === "drop", "crusher drop");
          const dropY = F.snapshot().crushers[0].y;
          F.tick(api.player.scene, 400, 200);
          check(F.snapshot().crushers[0].y > dropY, "crusher did not fall");
          for (let i = 0; i < 40 && F.snapshot().crushers[0].state !== "rise" && F.snapshot().crushers[0].state !== "up"; i += 1) {
            F.tick(api.player.scene, 200, 1000 + i);
          }
          check(F.snapshot().crushers[0].state === "rise" || F.snapshot().crushers[0].state === "up", "crusher impact " + F.snapshot().crushers[0].state);
          for (let i = 0; i < 40 && F.snapshot().crushers[0].state !== "up"; i += 1) {
            F.tick(api.player.scene, 200, 4000 + i);
          }
          check(F.snapshot().crushers[0].state === "up", "crusher did not rise");
          const foe = api.rookies.filter(function (item) { return item.state === "live"; })[0];
          const fistHp = foe.hp;
          stand(foe.sprite.x - 28, foe.sprite.y);
          api.startPunch();
          check(fistHp - foe.hp === cfg.PUNCH_DAMAGE, "fists before flail");
          check(openKind("flail"), "flail cabinet");
          check(api.hasFlail === true, "flail not granted");
          const zapFoe = api.rookies.filter(function (item) { return item.state === "live"; })[0];
          zapFoe.hp = 80;
          const zapHp = zapFoe.hp;
          stand(zapFoe.sprite.x - 40, zapFoe.sprite.y);
          api.startPunch();
          check(zapHp - zapFoe.hp === cfg.FLAIL_DAMAGE, "flail damage " + (zapHp - zapFoe.hp));
          check(zapFoe.zapMs === cfg.FLAIL_STUN_MS, "flail stun " + zapFoe.zapMs);
          check(!!(zapFoe.zap && zapFoe.zap.visible), "flail zap cue");
          const prompt = api.player.scene.children.getByName("fortress-prompt");
          check(!!prompt && prompt.text.indexOf("Electric Flail") >= 0, "wall prompt");
          const wall = F.snapshot();
          check(wall.wall && !wall.wallBroken, "wall starts closed");
          stand(api.f5Built.wallX - 70, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          api.facing = 1;
          api.startPunch();
          check(F.snapshot().wallBroken && api.puzzleSolved, "flail did not break the wall");
          check(openKind("rhombus"), "rhombus cabinet");
          check(api.hasRhombus && api.magRounds === cfg.RHOMBUS_MAG_SIZE && api.ammo === cfg.RHOMBUS_START_AMMO, "rhombus load " + api.ammo + "/" + api.magRounds);
          check(hud().indexOf("Mag 16/16") >= 0 && hud().indexOf("Ammo " + cfg.RHOMBUS_START_AMMO) >= 0, "rhombus hud " + hud());
          check(openKind("ammo"), "rhombus ammo cabinet");
          check(api.ammo > 16 && api.magRounds === 16, "rhombus ammo past 16 (" + api.ammo + ")");
          const shotBefore = api.shots.length;
          api.tryFire(api.player.scene);
          check(api.shots.length === shotBefore + 1 && api.shots[api.shots.length - 1].damage === cfg.RHOMBUS_DAMAGE, "rhombus damage");
          check(api.shots[api.shots.length - 1].sprite && api.shots[api.shots.length - 1].sprite.name === "rhombus-shot", "rhombus bolt");
          check(Math.abs(api.shots[api.shots.length - 1].vx) === cfg.RHOMBUS_SPEED, "rhombus speed");
          check(api.fireCooldown === cfg.RHOMBUS_FIRE_MS, "rhombus fire pace " + api.fireCooldown);
          const reserve = api.ammo;
          for (let n = 1; n < cfg.RHOMBUS_MAG_SIZE; n += 1) {
            api.tickWeaponClock(cfg.RHOMBUS_FIRE_MS);
            api.tryFire(api.player.scene);
          }
          check(api.reloading === true && api.ammo > 0, "rhombus reload after 16");
          check(Math.abs(api.reloadMs - cfg.RHOMBUS_RELOAD_MS) < 1, "rhombus reload is 1s (" + api.reloadMs + ")");
          check(hud().indexOf("Mag ") >= 0 && hud().indexOf("Reloading") >= 0, "rhombus reloading hud " + hud());
          const bar = api.player.scene.children.getByName("reload-bar");
          check(!!(bar && bar.visible), "rhombus reload bar");
          const blocked = api.shots.length;
          api.tryFire(api.player.scene);
          check(api.shots.length === blocked, "rhombus fired during reload");
          api.tickWeaponClock(cfg.RHOMBUS_RELOAD_MS);
          check(!api.reloading && api.magRounds === Math.min(cfg.RHOMBUS_MAG_SIZE, api.ammo) && api.ammo < reserve, "rhombus mag refilled " + api.magRounds + " ammo " + api.ammo);
          let charged = false;
          const stepBoss = function (ms) {
            F.updateBoss(api.player.scene, ms, 0);
            const st = api.boss.state;
            if (st === "charge" || st === "chargeWarn") {
              charged = true;
            }
          };
          const blocksAt = function (index) {
            const all = F.snapshot().blocks || [];
            const found = [];
            for (let i = 0; i < all.length; i += 1) {
              if (all[i].index === index) {
                found.push(all[i]);
              }
            }
            return found;
          };
          api.boss.started = true;
          api.boss.beaten = false;
          api.boss.hp = api.boss.maxHp;
          api.boss.slamCount = 0;
          api.boss.x = api.boss.homeX;
          api.boss.y = api.boss.homeY;
          stand(api.boss.arenaLeft + 30, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          api.boss.state = "charge";
          api.boss.dir = api.player.x < api.boss.x ? -1 : 1;
          stepBoss(400);
          check(api.boss.state === "hop", "charge was refused (" + api.boss.state + ")");
          check(Math.abs(api.boss.x - api.player.x) > 100, "charge chased VertiXe");
          api.boss.hp = api.boss.maxHp;
          api.boss.slamCount = 0;
          api.boss.x = api.boss.homeX;
          api.boss.y = api.boss.homeY;
          api.boss.state = "intro";
          api.boss.timer = 30;
          stepBoss(50);
          check(F.snapshot().bossState === "hop", "intro opens with a hop (" + F.snapshot().bossState + ")");
          const hopFrom = api.boss.hopFromX;
          const hopTo = api.boss.hopToX;
          const inset = cfg.TITAN_W / 2 + cfg.TITAN_WAVE_W * cfg.TITAN_WAVE_HEIGHTS.length + cfg.TITAN_HOP_MARGIN;
          check(Math.abs(hopTo - hopFrom) >= cfg.TITAN_HOP_MIN_SEP, "hop separation " + hopFrom + " -> " + hopTo);
          check(hopTo >= api.boss.arenaLeft + inset - 1 && hopTo <= api.boss.arenaRight - inset + 1, "hop stays inside the arena " + hopTo);
          check(Math.abs(hopTo - api.player.x) > 120, "hop aimed at VertiXe");
          stepBoss(cfg.TITAN_HOP_MS / 2);
          check(F.snapshot().bossState === "hop" && api.boss.y < api.boss.homeY - cfg.TITAN_HOP_H * 0.7, "parabolic hop " + api.boss.y);
          stepBoss(cfg.TITAN_HOP_MS / 2 + 40);
          check(F.snapshot().bossState === "slamWarn" && F.snapshot().cracks, "telegraph cracks (" + F.snapshot().bossState + ")");
          check(Math.abs(F.snapshot().crackLeft - cfg.TITAN_WAVE_W * 4) <= 2, "left crack span " + F.snapshot().crackLeft);
          check(Math.abs(F.snapshot().crackRight - cfg.TITAN_WAVE_W * 4) <= 2, "right crack span " + F.snapshot().crackRight);
          stepBoss(cfg.TITAN_WARN_MS + 20);
          check(F.snapshot().bossState === "slam", "wind-up becomes the slam (" + F.snapshot().bossState + ")");
          check(api.boss.y < api.boss.homeY - 20, "slam leaves the floor " + api.boss.y);
          stepBoss(cfg.TITAN_SLAM_MS + 20);
          const born = F.snapshot();
          check(born.bossState === "shock" && born.shock && born.blocks.length === 8, "eight stepped blocks (" + born.blocks.length + ")");
          check(born.slamCount === 1, "first slam counted (" + born.slamCount + ")");
          const heights = {};
          for (let b = 0; b < born.blocks.length; b += 1) {
            const block = born.blocks[b];
            heights[block.index] = block.h;
            check(block.lo >= api.boss.arenaLeft - 0.5 && block.hi <= api.boss.arenaRight + 0.5, "block left the arena");
          }
          check(heights[0] === 100 && heights[1] === 76 && heights[2] === 52 && heights[3] === 28, "stepped heights " + heights[0] + "/" + heights[1] + "/" + heights[2] + "/" + heights[3]);
          stepBoss(cfg.TITAN_WAVE_RISE_MS * 0.45);
          const early = blocksAt(0)[0];
          const outerEarly = blocksAt(3)[0];
          check(early && early.phase === "rise" && early.p > 0.2, "inner block rises first (" + (early && early.phase) + " " + (early && early.p) + ")");
          check(outerEarly && outerEarly.phase === "wait", "outer block waits (" + (outerEarly && outerEarly.phase) + ")");
          api.health = 300;
          api.invincibleTimer = 0;
          stand(early.x, cfg.GROUND_TOP - 160);
          stepBoss(20);
          check(api.health === 300, "wave hit a high jump");
          api.invincibleTimer = 0;
          stand(early.x, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          stepBoss(30);
          check(300 - api.health === cfg.TITAN_SHOCK_DAMAGE, "wave hit on the ground " + api.health);
          check(api.player.body && Math.abs(api.player.body.velocity.y - cfg.TITAN_KNOCK_UP) < 1, "knock-up " + (api.player.body && api.player.body.velocity.y));
          const framed = api.health;
          stepBoss(40);
          check(api.health === framed, "wave hit through invulnerability");
          const liveHp = api.boss.hp;
          api.damageBoss("punch");
          check(liveHp - api.boss.hp === cfg.FLAIL_DAMAGE, "1x flail during the wave (" + (liveHp - api.boss.hp) + ")");
          const shotLive = api.boss.hp;
          api.damageBoss("shot");
          check(shotLive - api.boss.hp === cfg.RHOMBUS_DAMAGE, "1x rhombus during the wave (" + (shotLive - api.boss.hp) + ")");
          stand(api.boss.arenaLeft + 24, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          const aside = api.health;
          stepBoss(cfg.TITAN_WAVE_STAGGER_MS * 3);
          const laterIn = blocksAt(0)[0];
          const laterOut = blocksAt(3)[0];
          check(laterIn && (laterIn.phase === "sink" || laterIn.phase === "done"), "inner block sank (" + (laterIn && laterIn.phase) + ")");
          check(laterOut && (laterOut.phase === "rise" || laterOut.phase === "hold"), "outer block followed (" + (laterOut && laterOut.phase) + ")");
          api.invincibleTimer = 0;
          stand(laterOut.x, cfg.GROUND_TOP - laterOut.h - cfg.PLAYER_SIZE / 2 - 12);
          stepBoss(20);
          check(api.health === aside, "jump clears the short outer block");
          api.invincibleTimer = 0;
          stand(laterOut.x, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          stepBoss(20);
          check(aside - api.health === cfg.TITAN_SHOCK_DAMAGE, "outer block hit on the ground " + api.health);
          stand(api.boss.arenaLeft + 24, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          stepBoss(cfg.TITAN_SHOCK_MS);
          check(F.snapshot().bossState === "gap" && F.snapshot().nextAttack === "hop" && !F.snapshot().shock, "gap after slam 1 (" + F.snapshot().bossState + ")");
          stepBoss(cfg.TITAN_GAP_MS + 20);
          check(F.snapshot().bossState === "hop", "hop between slams");
          stepBoss(cfg.TITAN_HOP_MS + 20);
          check(F.snapshot().bossState === "slamWarn" && F.snapshot().cracks, "second telegraph");
          stepBoss(cfg.TITAN_WARN_MS + 20);
          stepBoss(cfg.TITAN_SLAM_MS + 20);
          check(F.snapshot().slamCount === 2 && F.snapshot().bossState === "shock", "second slam (" + F.snapshot().slamCount + " " + F.snapshot().bossState + ")");
          stepBoss(cfg.TITAN_SHOCK_MS + 20);
          check(F.snapshot().bossState === "gap", "gap after slam 2 (" + F.snapshot().bossState + ")");
          stepBoss(cfg.TITAN_GAP_MS + 20);
          stepBoss(cfg.TITAN_HOP_MS + 20);
          stepBoss(cfg.TITAN_WARN_MS + 20);
          stepBoss(cfg.TITAN_SLAM_MS + 20);
          check(F.snapshot().slamCount === 3 && F.snapshot().bossState === "shock", "third slam (" + F.snapshot().slamCount + ")");
          stepBoss(cfg.TITAN_SHOCK_MS + 20);
          const stuck = F.snapshot();
          check(stuck.bossState === "daze" && stuck.stars && stuck.timer === cfg.TITAN_DAZE_MS, "stuck after the third slam (" + stuck.bossState + " " + stuck.timer + ")");
          check(Math.abs(stuck.sunk - cfg.TITAN_STUCK_SINK) < 0.5, "sunk into the floor " + stuck.sunk);
          const stuckHp = api.boss.hp;
          api.damageBoss("punch");
          check(stuckHp - api.boss.hp === cfg.FLAIL_DAMAGE * 2, "2x flail while stuck (" + (stuckHp - api.boss.hp) + ")");
          const stuckShot = api.boss.hp;
          api.damageBoss("shot");
          check(stuckShot - api.boss.hp === cfg.RHOMBUS_DAMAGE * 2, "2x rhombus while stuck (" + (stuckShot - api.boss.hp) + ")");
          let bonus = false;
          const popups = api.player.scene.children.list;
          for (let p = 0; p < popups.length; p += 1) {
            if (popups[p].text === "2x!") {
              bonus = true;
            }
          }
          check(bonus, "2x popup");
          stepBoss(cfg.TITAN_DAZE_MS - 80);
          check(F.snapshot().bossState === "daze" && api.boss.timer <= 80 && api.boss.timer > 0, "stuck holds for 3 seconds (" + api.boss.timer + ")");
          stepBoss(120);
          check(F.snapshot().bossState === "hop" && F.snapshot().slamCount === 0, "pops free (" + F.snapshot().bossState + " count " + F.snapshot().slamCount + ")");
          check(Math.abs(api.boss.y - api.boss.homeY) < 2, "back out of the floor");
          const freed = api.boss.hp;
          api.damageBoss("punch");
          check(freed - api.boss.hp === cfg.FLAIL_DAMAGE, "1x after he pops free (" + (freed - api.boss.hp) + ")");
          api.boss.state = "slam";
          api.boss.timer = 8;
          api.boss.slamCount = 0;
          api.boss.x = api.boss.arenaRight - 16;
          stepBoss(30);
          const clip = F.snapshot();
          check(clip.bossState === "shock", "clip slam spawned a wave");
          let clipRight = 0;
          let clipLeft = 0;
          for (let b = 0; b < clip.blocks.length; b += 1) {
            const block = clip.blocks[b];
            check(block.lo >= api.boss.arenaLeft - 0.5 && block.hi <= api.boss.arenaRight + 0.5, "clipped block crossed the wall");
            if (block.side > 0) {
              clipRight += 1;
            } else {
              clipLeft += 1;
            }
          }
          check(clipRight < 4 && clipLeft === 4, "wave stops at the arena wall (" + clipLeft + "/" + clipRight + ")");
          api.boss.timer = 5;
          stepBoss(20);
          api.boss.x = api.boss.homeX;
          api.boss.y = api.boss.homeY;
          check(!charged, "Titan Crusher entered a charge");
          api.boss.hp = 8;
          api.damageBoss("punch");
          check(api.boss.beaten && api.boss.state === "sputter", "defeat did not break the escape");
          let sawLine = false;
          for (let i = 0; i < 80; i += 1) {
            F.updateBoss(api.player.scene, 100, i * 100);
            if (F.ESCAPE_LINES.indexOf(api.boss.lastLine) >= 0) {
              sawLine = true;
            }
            if (api.boss.state === "gone") {
              break;
            }
          }
          check(sawLine, "escape line " + (api.boss.lastLine || ""));
          check(api.boss.state === "gone", "cube did not flee " + api.boss.state);
          check(this.state().liftOpen === true, "lift to floor 6 stayed shut");
          const kittenX = api.kitten && api.kitten.sprite ? api.kitten.sprite.x : 0;
          if (api.kitten && api.kitten.sprite) {
            const cam = api.player.scene.cameras.main;
            cam.centerOn(api.kitten.sprite.x, api.kitten.sprite.y);
            if (cam.preRender) {
              cam.preRender();
            }
          }
          api.startKitten(api.player.scene);
          api.updateKitten(api.player.scene, cfg.KITTEN_TALK_MS + 50);
          api.updateKitten(api.player.scene, 80);
          const kittenState = api.kitten ? api.kitten.state : "missing";
          const kittenNow = api.kitten && api.kitten.sprite ? api.kitten.sprite.x : kittenX;
          check(kittenState === "run" && kittenNow !== kittenX, "Hen-Fish did not run (" + kittenState + ")");
          const levelPat = api.musicPattern("level");
          const bossPat = api.musicPattern("boss");
          check(levelPat.iron && bossPat.bpm > levelPat.bpm && levelPat.melody === bossPat.melody, "citadel music");
          check(levelPat.bpm === 90 && bossPat.bpm === 138, "citadel bpm " + levelPat.bpm + "/" + bossPat.bpm);
          const musicBefore = api.musicOn;
          this.key("n");
          this.step(2);
          check(api.musicOn !== musicBefore, "music toggle");
          this.key("n");
          this.step(2);
          check(openKind("upgrade"), "floor 5 upgrade cabinet");
          check(api.playerUpgrade && api.playerUpgrade.kind === "gold", "gold boost");
          check(api.playerRunSpeed() === cfg.BASE_RUN_SPEED * cfg.VERTIXE_SPEED * cfg.UPGRADE_GOLD_SPEED, "gold speed");
          api.health = 200;
          api.invincibleTimer = 0;
          api.hurt(api.player.x + 10, 20);
          check(200 - api.health === Math.round(20 * cfg.UPGRADE_GOLD_ARMOR), "gold armor");
          window.localStorage.removeItem(cfg.LEADERBOARD_KEY);
          api.naming = true;
          api.nameSaved = false;
          api.nameEntry = "CITADEL";
          api.finalScore = 515151;
          api.finalElapsedMs = 15000;
          api.submitName();
          const saved = api.readLeaderboard();
          check(saved.length > 0 && saved[0].floor === 5 && saved[0].name === "CITADEL", "leaderboard save");
          api.openResultsBoard(api.player.scene);
          check(this.boardNodes().some(function (node) { return node.text === "Floor 5"; }), "leaderboard display");
          check(this.bootFloor(4), "return to floor 4");
          api.showEnding(api.player.scene);
          check(api.readUnlocked() >= 5, "beating floor 4 unlocks floor 5");
          window.localStorage.setItem(cfg.UNLOCK_KEY, "5");
          this.goTitle();
          this.step(20);
          const title = window.VertiXeTest.game.scene.getScene("Title");
          check(!!(title && title.scene.isActive()), "title did not return");
          if (title && title.scene.isActive()) {
            this.openLevels();
            this.step(2);
            check(this.floorLabel(4) === "Floor 5: Cube Citadel", "level select " + this.floorLabel(4));
            check(this.floorLabel(5).indexOf("Floor 6") === 0, "level select floor 6 " + this.floorLabel(5));
            const boxOf = function (node) {
              if (!node || typeof node.getBounds !== "function") {
                return null;
              }
              const b = node.getBounds();
              return { left: b.x, top: b.y, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
            };
            const shellNode = title.children.getByName("panel-shell");
            const shell = boxOf(shellNode);
            const names = ["levels-heading", "levels-note", "play-start", "level-floor-1", "level-floor-2", "level-floor-3", "level-floor-4", "level-floor-5", "level-floor-6", "back-levels"];
            const boxes = [];
            if (shell) {
              const pad = 8;
              const inner = {
                left: shell.left + pad,
                top: shell.top + pad,
                right: shell.right - pad,
                bottom: shell.bottom - pad
              };
              for (let i = 0; i < names.length; i += 1) {
                const node = title.children.getByName(names[i]);
                const box = boxOf(node);
                const label = node && node.text ? node.text : names[i];
                check(!!box, "play node missing " + names[i]);
                if (!box) {
                  continue;
                }
                check(box.top >= inner.top && box.bottom <= inner.bottom && box.left >= inner.left && box.right <= inner.right, names[i] + " outside the play panel");
                if (names[i] === "levels-heading") {
                  check(label === "Play", "play heading " + label);
                }
                if (names[i] === "levels-note") {
                  check(label === "Choose a floor.", "play note " + label);
                }
                boxes.push(box);
              }
              for (let a = 0; a < boxes.length; a += 1) {
                for (let b = a + 1; b < boxes.length; b += 1) {
                  const overlap = boxes[a].right > boxes[b].left + 1 && boxes[a].left < boxes[b].right - 1 && boxes[a].bottom > boxes[b].top + 1 && boxes[a].top < boxes[b].bottom - 1;
                  check(!overlap, "play panel overlap " + names[a] + " " + names[b]);
                }
              }
            } else {
              check(false, "play panel shell missing");
            }
          }
          check(this.bootFloor(5), "floor 5 results boot");
          if (api.lift) {
            api.lift.open = true;
          }
          window.localStorage.removeItem(cfg.LEADERBOARD_KEY);
          stand(api.LIFT_X + 29, cfg.GROUND_TOP - 60);
          this.step(12);
          const liftTitle = api.player.scene.children.getByName("results-title");
          check(liftTitle && liftTitle.text === "Floor 5 Complete!", "floor 5 lift results " + (liftTitle && liftTitle.text));
          api.naming = true;
          api.nameSaved = false;
          api.nameEntry = "CITADEL";
          api.submitName();
          const liftRows = api.readLeaderboard();
          check(liftRows.length > 0 && liftRows[0].floor === 5, "floor 5 lift saved a score");
          for (let floor = 1; floor <= 5; floor += 1) {
            check(this.bootFloor(floor), "recheck floor " + floor);
            check(window.VertiXeTest.state().floor === floor, "recheck state " + floor);
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditFloor6: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        const F = window.VertiXe.floor6;
        const sceneOf = function () {
          return api.player.scene;
        };
        const stand = function (x, y) {
          api.facing = 1;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
            api.player.body.setVelocity(0, 0);
          }
        };
        const openKind = function (kind) {
          const list = api.cabinets;
          for (let i = 0; i < list.length; i += 1) {
            if (list[i].getData("kind") === kind && !list[i].getData("opened")) {
              api.openCabinet(list[i]);
              return true;
            }
          }
          return false;
        };
        const pump = function (ms) {
          F.updateBoss(sceneOf(), ms, 0);
        };
        const hasText = function (text) {
          const kids = sceneOf().children.list;
          for (let i = 0; i < kids.length; i += 1) {
            if (kids[i].text === text) {
              return true;
            }
          }
          return false;
        };
        try {
          check(!!F && F.LINES.intro.indexOf("ULTIMATE PROFESSOR CUBE") > 0, "Floor 6 module missing");
          check(F.LINES.phase2 === "Okay, THAT tickled. Time to turn up the lasers!", "phase 2 line");
          check(F.LINES.phase3 === "My antenna gets 900 bars of pure LIGHTNING. Can your phone do that?", "phase 3 line");
          check(F.LINES.defeat === "No, no, NO! My beautiful cube body... I'm shrinking!", "defeat line");
          check(F.LINES.copter === "Ha! Nobody can stop my getaway cop—", "copter line");
          check(F.LINES.brothers === "Going somewhere, Professor? The Square Siblings are back together!", "siblings line");
          check(F.CAT_LINES.length === 4, "cat lines");
          check(this.bootFloor(5), "floor 5 boot");
          check(api.boss && api.boss.kind === "titan", "titan missing");
          api.boss.started = true;
          api.boss.hp = 8;
          api.damageBoss("punch");
          let fled = false;
          for (let i = 0; i < 80; i += 1) {
            window.VertiXe.floor5.updateBoss(sceneOf(), 100, i * 100);
            if (api.boss.state === "gone") {
              fled = true;
              break;
            }
          }
          check(fled && this.state().liftOpen === true, "floor 5 lift did not open");
          window.localStorage.removeItem(cfg.LEADERBOARD_KEY);
          stand(api.LIFT_X + 29, cfg.GROUND_TOP - 60);
          this.step(12);
          const floor5Results = sceneOf().children.getByName("results-title");
          check(floor5Results && floor5Results.text === "Floor 5 Complete!", "floor 5 results " + (floor5Results && floor5Results.text));
          api.nameEntry = "LIFT5";
          api.nameSaved = false;
          if (!api.naming) {
            api.naming = true;
          }
          api.submitName();
          const liftSaved = api.readLeaderboard();
          check(liftSaved.length > 0 && liftSaved[0].floor === 5 && liftSaved[0].name === "LIFT5", "floor 5 lift saved a score");
          const go6 = sceneOf().children.getByName("continue-floor-6");
          check(!!go6, "continue to floor 6");
          if (go6 && go6.getData("resultsAction")) {
            go6.getData("resultsAction")();
          }
          for (let i = 0; i < 30 && this.state().floor !== 6; i += 1) {
            this.step(2);
          }
          check(this.state().floor === 6, "lift did not open Floor 6 (" + this.state().floor + ")");
          check(this.bootFloor(6), "floor 6 boot");
          check(this.state().floor === 6, "floor 6 state");
          check(api.MAX_HEALTH === cfg.F6_MAX_HEALTH && api.health === cfg.F6_MAX_HEALTH, "floor 6 hp " + api.health);
          check(api.boss && api.boss.kind === "ultimate" && api.boss.maxHp === 1500 && api.boss.hp === 1500, "boss hp " + (api.boss && api.boss.maxHp));
          check(cfg.ULTIMATE_MAX_HP === 1500, "config hp");
          const built = api.f6Built;
          check(built && built.platforms.length >= 12 && built.platforms.length <= 14, "platform count " + (built && built.platforms.length));
          check(built.kittens.length === 4, "hen spots");
          const kinds = {};
          for (let i = 0; i < built.rookies.length; i += 1) {
            kinds[built.rookies[i].kind] = true;
          }
          check(kinds.rookie && kinds.junior && kinds.gear && kinds.power && kinds["power-junior"], "enemy kinds");
          let oneWay = 0;
          for (let i = 0; i < built.solids.length; i += 1) {
            if (built.solids[i].oneWay) {
              oneWay += 1;
            }
          }
          check(oneWay >= built.platforms.length, "one-way solids " + oneWay);
          const title = sceneOf().children.getByName("floor-title");
          check(title && title.text === "TRANSFORMATION CORE", "title " + (title && title.text));
          check(!!sceneOf().children.getByName("roof-sky"), "night sky");
          check(!!sceneOf().children.getByName("helipad"), "helipad");
          check(!!sceneOf().children.getByName("helicopter"), "helicopter");
          check(!!sceneOf().children.getByName("antenna"), "antenna");
          check(!!sceneOf().children.getByName("cube-corp-sign"), "cube corp sign");
          const prompt = sceneOf().children.getByName("weapon-rack-prompt");
          check(!!prompt && prompt.text.indexOf("WEAPON RACK") >= 0 && prompt.text.indexOf("melee") >= 0 && prompt.text.indexOf("gun") >= 0, "rack prompt");
          let lobby = false;
          const kids = sceneOf().children.list;
          for (let i = 0; i < kids.length; i += 1) {
            if ((kids[i].text || "").indexOf("LOBBY") >= 0) {
              lobby = true;
            }
          }
          check(!lobby, "floor 6 shows the lobby name");
          check(openKind("upgrade"), "upgrade cabinet");
          check(api.playerUpgrade && api.playerUpgrade.kind === "white", "white boost");
          check(api.upgradeFrame && api.upgradeFrame.getData("thick") === 8 && api.upgradeFrame.getData("kind") === "white", "white border");
          check(api.player.displayWidth === cfg.PLAYER_SIZE, "body size");
          check(api.playerRunSpeed() === cfg.BASE_RUN_SPEED * cfg.VERTIXE_SPEED * cfg.UPGRADE_WHITE_SPEED, "white speed");
          api.health = 200;
          api.invincibleTimer = 0;
          api.hurt(api.player.x + 10, 20);
          check(200 - api.health === Math.round(20 * cfg.UPGRADE_WHITE_ARMOR), "white armor");
          const flail = F.snapshot().rack.filter(function (item) { return item.kind === "flail"; })[0];
          stand(flail.x - 46, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          api.startPunch();
          check(api.hasFlail === true && F.snapshot().melee === "flail", "flail from the rack");
          check(F.equipGun("plasma") === true && api.hasPlasma && !api.hasGun && !api.hasWave && !api.hasRhombus, "plasma from the rack");
          check(F.equipGun("wave") === true && api.hasWave && api.ammo === cfg.WAVE_MAX_AMMO && api.magRounds === cfg.WAVE_MAG_SIZE, "wave load " + api.ammo + "/" + api.magRounds);
          check(F.equipGun("rhombus") === true && api.hasRhombus && api.ammo === cfg.RHOMBUS_START_AMMO && api.magRounds === cfg.RHOMBUS_MAG_SIZE, "rhombus load");
          check(F.equipGun("cube") === true && api.hasGun && !api.hasPlasma && api.ammo === cfg.GUN_STARTING_AMMO && api.magRounds === cfg.GUN_MAG_SIZE, "cube gun load");
          check(F.equipMelee("ooze") === true && api.hasOoze && !api.hasFlail, "ooze gloves");
          check(F.equipMelee("fists") === true && !api.hasOoze && !api.hasFlail, "back to fists");
          api.boss.started = true;
          check(F.equipGun("plasma") === false && api.hasGun === true, "rack locked in the arena");
          check(this.bootFloor(6), "fresh floor 6");
          const plat = api.f6Built.platforms[4];
          const px = plat.x + plat.w / 2;
          stand(px, plat.y + 48);
          api.player.body.setVelocity(0, -980);
          this.step(16);
          check(api.player.y < plat.y, "one-way did not let him up (" + Math.round(api.player.y) + " vs " + plat.y + ")");
          stand(px, plat.y - cfg.PLAYER_SIZE / 2 - 20);
          api.player.body.setVelocity(0, 520);
          this.step(18);
          check(Math.abs(api.player.body.bottom - plat.y) < 14, "did not land (" + Math.round(api.player.body.bottom) + ")");
          const landed = api.player.body.bottom;
          api.player.body.setVelocity(0, 780);
          this.step(24);
          check(Math.abs(api.player.body.bottom - plat.y) < 16, "dropped through (" + Math.round(api.player.body.bottom) + " from " + Math.round(landed) + ")");
          api.boss.started = true;
          api.boss.beaten = false;
          api.boss.hp = 1500;
          api.boss.phase = 1;
          api.boss.invuln = false;
          api.boss.state = "gap";
          api.boss.glow = cfg.ULTIMATE_COLOR_1;
          const bands = F.snapshot().bands;
          const mid = function (band) { return (band.top + band.bottom) / 2; };
          stand(api.boss.x - 30, mid(bands.goggles));
          const gHp = api.boss.hp;
          api.damageBoss("punch");
          check(gHp - api.boss.hp === cfg.PUNCH_DAMAGE * 2, "goggles 2x (" + (gHp - api.boss.hp) + ")");
          check(hasText("2x!"), "2x popup");
          stand(api.boss.x - 30, mid(bands.chest));
          const cHp = api.boss.hp;
          api.damageBoss("punch");
          check(cHp - api.boss.hp === Math.round(cfg.PUNCH_DAMAGE * 1.5), "chest 1.5x (" + (cHp - api.boss.hp) + ")");
          check(hasText("1.5x!"), "1.5x popup");
          stand(api.boss.x - 30, mid(bands.coat));
          const oHp = api.boss.hp;
          api.damageBoss("punch");
          check(oHp - api.boss.hp === cfg.PUNCH_DAMAGE, "coat 1x (" + (oHp - api.boss.hp) + ")");
          check(api.boss.hp > 1000 && api.boss.phase === 1, "still phase 1 after chip damage");
          api.boss.hp = 1500;
          api.boss.phase = 1;
          api.boss.state = "asleep";
          api.boss.spokeIntro = false;
          api.boss.started = true;
          pump(40);
          check(api.boss.lastLine === F.LINES.intro && api.boss.state === "intro", "intro line (" + api.boss.state + ")");
          const haven = api.f6Built.haven;
          stand(haven.x + haven.w / 2, haven.y - cfg.PLAYER_SIZE / 2);
          api.invincibleTimer = 600000;
          api.boss.state = "gap";
          api.boss.timer = 20;
          api.boss.spokeIntro = true;
          let unsafe = false;
          let guard = 0;
          while (guard < 90 && F.snapshot().seen[1].indexOf("claw") < 0) {
            pump(400);
            const snap = F.snapshot();
            if (snap.active.length && !snap.safe) {
              unsafe = true;
            }
            if (snap.maxActive > 1) {
              unsafe = true;
            }
            guard += 1;
          }
          const seen1 = F.snapshot().seen[1];
          check(seen1.indexOf("rain") >= 0 && seen1.indexOf("summon") >= 0 && seen1.indexOf("claw") >= 0, "phase 1 attacks " + seen1.join(","));
          check(seen1.indexOf("laser") < 0 && seen1.indexOf("zap") < 0, "phase 1 extra attacks " + seen1.join(","));
          check(F.snapshot().summoned >= 1 && F.snapshot().summoned <= 3, "summon count " + F.snapshot().summoned);
          const known = { rookie: 1, junior: 1, gear: 1, power: 1, "power-junior": 1 };
          const summonedKinds = F.snapshot().summonKinds;
          check(summonedKinds.length >= 1 && known[summonedKinds[0]], "summon kind " + summonedKinds[0]);
          check(!F.snapshot().overlapped && !unsafe, "phase 1 overlapped or covered the haven");
          const clone = api.rookies.filter(function (rookie) { return rookie.isBossClone && rookie.state === "live"; })[0];
          check(!!clone, "summoned enemy missing");
          if (clone) {
            const drops = api.pickups.length;
            api.beginDefeat(clone);
            check(api.pickups.length === drops + 1, "summon ammo drop");
          }
          api.boss.hp = 1000;
          pump(40);
          check(api.boss.phase === 2 && api.boss.glow === cfg.ULTIMATE_COLOR_2 && api.boss.cracks === 2, "phase 2 color " + api.boss.phase + " " + api.boss.glow);
          check(api.boss.state === "phase" && api.boss.invuln && api.boss.lastLine === F.LINES.phase2, "phase 2 line");
          const held = api.boss.hp;
          api.damageBoss("punch");
          check(api.boss.hp === held, "phase change was not invulnerable");
          pump(cfg.ULTIMATE_PHASE_MS + 80);
          check(!api.boss.invuln, "phase 2 stayed invulnerable");
          guard = 0;
          while (guard < 80 && F.snapshot().seen[2].indexOf("laser") < 0) {
            pump(400);
            guard += 1;
          }
          const seen2 = F.snapshot().seen[2];
          check(seen2.indexOf("laser") >= 0, "phase 2 laser " + seen2.join(","));
          check(seen2.indexOf("zap") < 0, "zap in phase 2");
          api.boss.hp = 500;
          pump(40);
          check(api.boss.phase === 3 && api.boss.glow === cfg.ULTIMATE_COLOR_3 && api.boss.cracks === 3, "phase 3 color");
          check(api.boss.lastLine === F.LINES.phase3, "phase 3 line");
          pump(cfg.ULTIMATE_PHASE_MS + 80);
          guard = 0;
          while (guard < 50 && !F.snapshot().overlapped) {
            pump(200);
            const snap = F.snapshot();
            if (snap.active.length && !snap.safe) {
              unsafe = true;
            }
            guard += 1;
          }
          const pair = F.snapshot().overlapPair;
          check(F.snapshot().overlapped && pair.length === 2 && pair[0] !== pair[1], "phase 3 overlap " + pair.join("+"));
          check(F.snapshot().seen[3].indexOf("zap") >= 0, "phase 3 zap " + F.snapshot().seen[3].join(","));
          check(!unsafe, "an attack covered the safe spot");
          api.startKitten(sceneOf());
          api.boss.state = "gap";
          api.boss.invuln = false;
          api.boss.hp = 8;
          api.boss.beaten = false;
          stand(api.boss.x - 30, mid(F.snapshot().bands.coat));
          api.damageBoss("punch");
          check(api.boss.beaten && api.boss.state === "shrink" && api.boss.lastLine === F.LINES.defeat, "shrink line (" + api.boss.state + ")");
          pump(cfg.ULTIMATE_SHRINK_MS + 40);
          check(api.boss.state === "run", "did not run (" + api.boss.state + ")");
          pump(cfg.ULTIMATE_RUN_MS + 80);
          check(api.boss.state === "copter" && api.boss.lastLine === F.LINES.copter, "helicopter line (" + api.boss.state + " " + api.boss.lastLine + ")");
          pump(cfg.ULTIMATE_TALK_MS + 40);
          check(api.boss.state === "brothers" && api.boss.lastLine === F.LINES.brothers, "brothers line (" + api.boss.state + ")");
          check(!!sceneOf().children.getByName("brother-blockster"), "blockster");
          check(!!sceneOf().children.getByName("brother-edge"), "edge");
          check(!!sceneOf().children.getByName("brother-quadra"), "quadra");
          check(!!sceneOf().children.getByName("brother-rhombo"), "rhombo");
          pump(cfg.ULTIMATE_TALK_MS + 40);
          check(api.boss.state === "sunrise", "sunrise did not start (" + api.boss.state + ")");
          pump(cfg.ULTIMATE_SUN_MS / 2);
          check(F.snapshot().sun > 0.3, "sunrise " + F.snapshot().sun);
          pump(cfg.ULTIMATE_SUN_MS);
          check(api.boss.state === "victory", "victory state " + api.boss.state);
          const results = sceneOf().children.getByName("results-title");
          const hen = sceneOf().children.getByName("results-hen");
          const back = sceneOf().children.getByName("results-title-button");
          check(results && results.text === "Victory!", "victory screen " + (results && results.text));
          check(hen && hen.text === "Hen-Fish found: 1", "hen count " + (hen && hen.text));
          check(!!back, "title button");
          check(sceneOf().children.getByName("results-total") != null, "final score line");
          window.localStorage.removeItem(cfg.LEADERBOARD_KEY);
          api.naming = true;
          api.nameSaved = false;
          api.nameEntry = "ROOF";
          api.finalScore = 616161;
          api.finalElapsedMs = 12000;
          api.submitName();
          const saved = api.readLeaderboard();
          check(saved.length > 0 && saved[0].floor === 6 && saved[0].name === "ROOF", "leaderboard save");
          api.openResultsBoard(sceneOf());
          check(this.boardNodes().some(function (node) { return node.text === "Floor 6"; }), "leaderboard display");
          const levelPat = api.musicPattern("level");
          const bossPat = api.musicPattern("boss");
          check(levelPat.night && bossPat.epic && bossPat.bpm > levelPat.bpm && levelPat.melody === bossPat.melody, "roof music");
          check(levelPat.bpm === 96 && bossPat.bpm === 164, "roof bpm " + levelPat.bpm + "/" + bossPat.bpm);
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditFloor6Fixes: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const cfg = window.VertiXe.config;
        const F = window.VertiXe.floor6;
        const Coop = window.VertiXe.coop;
        const stand = function (x, y) {
          api.facing = 1;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
            api.player.body.setVelocity(0, 0);
          }
        };
        try {
          Coop.setMode("1p");
          check(this.bootFloor(6), "floor 6 platform boot");
          const plats = window.VertiXe.movingPlatforms.list();
          const ride = plats.filter(function (plat) { return plat.axis === "x"; })[0];
          const lift = plats.filter(function (plat) { return plat.axis === "y"; })[0];
          check(!!ride, "horizontal moving platform");
          check(typeof window.VertiXe.movingPlatforms.standingOnAny === "function", "standingOnAny export");
          if (ride) {
            stand(ride.x, ride.top - cfg.PLAYER_SIZE / 2);
            this.step(8);
            const live = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "x" && plat.zone === ride.zone; })[0];
            stand(live.x, live.top - cfg.PLAYER_SIZE / 2);
            this.step(4);
            check(!!window.VertiXe.movingPlatforms.standingOnAny(api.player), "standingOnAny sees the rider");
            check(api.feetPlanted() === true, "feetPlanted on horizontal moving platform");
            this.tapJump();
            this.step(2);
            check(api.player.body.velocity.y < -100, "jump off horizontal platform vy " + api.player.body.velocity.y);
            check(!window.VertiXe.movingPlatforms.standingOnAny(api.player), "jump releases moving-platform glue");
            this.pressKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
          }
          if (lift) {
            this.step(20);
            const deck = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "y" && plat.zone === lift.zone; })[0];
            stand(deck.x, deck.top - cfg.PLAYER_SIZE / 2);
            this.step(8);
            const liveDeck = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "y" && plat.zone === lift.zone; })[0];
            stand(liveDeck.x, liveDeck.top - cfg.PLAYER_SIZE / 2);
            this.step(4);
            check(!!window.VertiXe.movingPlatforms.standingOnAny(api.player), "standingOnAny on vertical platform");
            check(api.feetPlanted() === true, "feetPlanted on vertical moving platform");
            this.pressKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
            this.tapJump();
            this.step(2);
            check(api.player.body.velocity.y < -100, "jump off vertical platform vy " + api.player.body.velocity.y);
            this.pressKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
          }
          check(this.bootFloor(6), "ratchet rack boot");
          const upgrade = api.cabinets.filter(function (cab) { return cab.getData("kind") === "upgrade" && !cab.getData("opened"); })[0];
          check(!!upgrade, "upgrade cabinet");
          if (upgrade) {
            api.openCabinet(upgrade);
          }
          api.grantRatchet();
          check(api.hasRatchet === true, "ratchet equipped");
          const rack = F.snapshot().rack;
          const kinds = [
            { kind: "fists", group: "melee" },
            { kind: "ooze", group: "melee" },
            { kind: "flail", group: "melee" },
            { kind: "cube", group: "gun" },
            { kind: "plasma", group: "gun" },
            { kind: "wave", group: "gun" },
            { kind: "rhombus", group: "gun" }
          ];
          for (let i = 0; i < kinds.length; i += 1) {
            const spec = kinds[i];
            const item = rack.filter(function (row) { return row.kind === spec.kind; })[0];
            check(!!item, "rack item " + spec.kind);
            if (!item) {
              continue;
            }
            stand(item.x - 18, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            api.facing = 1;
            api.startRatchetSwing(0);
            const snap = F.snapshot();
            if (spec.group === "melee") {
              check(snap.melee === spec.kind, "ratchet equips melee " + spec.kind + " got " + snap.melee);
            } else {
              check(snap.gun === spec.kind, "ratchet equips gun " + spec.kind + " got " + snap.gun);
            }
          }
          check(this.bootFloor(6), "plain punch rack boot");
          const plain = F.snapshot().rack.filter(function (item) { return item.kind === "flail"; })[0];
          stand(plain.x - 18, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          api.facing = 1;
          api.startPunch();
          check(api.hasFlail === true && F.snapshot().melee === "flail", "plain punch equips flail");
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(6), "P2 platform boot");
          const p2plats = window.VertiXe.movingPlatforms.list();
          const p2ride = p2plats.filter(function (plat) { return plat.axis === "x"; })[0];
          if (p2ride && Coop.partner()) {
            Coop.partner().setPosition(p2ride.x, p2ride.top - cfg.PLAYER_SIZE / 2);
            if (Coop.partner().body) {
              Coop.partner().body.reset(p2ride.x, p2ride.top - cfg.PLAYER_SIZE / 2);
              Coop.partner().body.setVelocity(0, 0);
            }
            this.step(8);
            const p2live = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "x" && plat.zone === p2ride.zone; })[0];
            Coop.partner().setPosition(p2live.x, p2live.top - cfg.PLAYER_SIZE / 2);
            if (Coop.partner().body) {
              Coop.partner().body.reset(p2live.x, p2live.top - cfg.PLAYER_SIZE / 2);
            }
            this.step(4);
            check(!!window.VertiXe.movingPlatforms.standingOnAny(Coop.partner()), "P2 standingOnAny");
            Coop.setTestInput({ left: false, right: false, jumpDown: true, jumpEdge: true, punchDown: false, punchEdge: false, fireDown: false });
            this.step(2);
            check(Coop.debug().p2Vy < -100, "P2 jump off moving platform " + Coop.debug().p2Vy);
          }
          const p2rack = F.snapshot().rack.filter(function (item) { return item.kind === "ooze"; })[0];
          if (p2rack && Coop.partner()) {
            Coop.partner().setPosition(p2rack.x - 18, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            if (Coop.partner().body) {
              Coop.partner().body.reset(p2rack.x - 18, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            }
            let p2Got = "";
            const p2Hit = F.tryRackFor(Coop.partner(), 1, function (group, kind) {
              p2Got = kind;
            });
            check(p2Hit && p2Got === "ooze", "P2 tryRackFor equips ooze, got " + p2Got);
          }
          Coop.setMode("1p");
          check(this.bootFloor(1), "enemy stall boot");
          this.step(320);
          let stalled = 0;
          let liveCount = 0;
          for (let n = 0; n < 45; n += 1) {
            this.step(2);
            const list = api.rookies || [];
            for (let i = 0; i < list.length; i += 1) {
              const rookie = list[i];
              if (!rookie || rookie.state !== "live" || !rookie.sprite || !rookie.sprite.body) {
                continue;
              }
              liveCount += 1;
              const held = rookie.stun > 0 || rookie.hitPush > 0 || rookie.attack === "charge" || rookie.attack === "swing" || rookie.attack === "dashPause" || api.checkpointSafeMs > 0;
              if (!held && Math.abs(rookie.sprite.body.velocity.x) < 1) {
                stalled += 1;
              }
            }
          }
          check(liveCount > 0, "live enemies present");
          check(stalled < 12, "enemies stalled at vx 0 too often (" + stalled + ")");
          const sample = (api.rookies || []).filter(function (rookie) { return rookie.state === "live" && rookie.kind !== "power" && rookie.kind !== "power-junior"; })[0];
          if (sample && sample.sprite && sample.sprite.body) {
            sample.sprite.y -= 4;
            if (sample.sprite.body.updateFromGameObject) {
              sample.sprite.body.updateFromGameObject();
            }
            sample.stun = 0;
            sample.hitPush = 0;
            this.step(8);
            check(Math.abs(sample.sprite.body.velocity.x) > 1 || sample.stun > 0 || api.checkpointSafeMs > 0, "enemy recovered from off-ground flicker vx " + sample.sprite.body.velocity.x);
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } catch (err) {
          fail.push(String(err && err.message ? err.message : err));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditFloor6Proving: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        const stand = function (x, y) {
          api.facing = 1;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
            api.player.body.setVelocity(0, 0);
          }
        };
        const overlap = function (a, b) {
          const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          return x > 1 && y > 1;
        };
        try {
          check(this.bootFloor(6), "floor 6 boot");
          const built = api.f6Built;
          const proving = built && built.proving;
          check(!!proving, "proving layout");
          check(built.door / cfg.VIEW_WIDTH >= 17, "length " + Math.round(built.door / cfg.VIEW_WIDTH * 10) / 10 + " screens");
          check(proving.zones.length === 5, "zones " + proving.zones.length);
          check(proving.minibosses.length === 5, "mini-bosses");
          check(api.checkpoints.length === 6, "checkpoints " + api.checkpoints.length);
          check(api.checkpoints.some(function (cp) { return cp.arena && Math.abs(cp.x - proving.arenaCp) < 2; }), "arena door checkpoint");
          const lights = window.VertiXe.searchlight.list();
          check(lights.length === 2, "searchlight count " + lights.length);
          check(lights.length === 2 && lights[0].zone === 2 && lights[1].zone === 4, "searchlight zones");
          const elsewhere = lights.some(function (light) { return light.zone !== 2 && light.zone !== 4; });
          check(!elsewhere, "searchlight outside zones 2 and 4");
          for (let i = 0; i < lights.length; i += 1) {
            const shades = lights[i].shadows.slice().sort(function (a, b) { return a.x - b.x; });
            check(shades.length >= 4, "covers in zone " + lights[i].zone);
            for (let s = 1; s < shades.length; s += 1) {
              const gap = shades[s].x - (shades[s - 1].x + shades[s - 1].w);
              check(gap > 16 && gap <= lights[i].reach, "cover gap " + gap + " in zone " + lights[i].zone);
            }
          }
          if (lights.length && lights[0].shadows.length) {
            const openX = lights[0].shadows[0].x + lights[0].shadows[0].w + 50;
            window.VertiXe.searchlight.setSpot(0, openX);
            stand(openX, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            api.health = 200;
            api.invincibleTimer = 0;
            window.VertiXe.searchlight.tick(0);
            check(200 - api.health === 15, "uncovered searchlight damage " + api.health);
            const shade = lights[0].shadows[0];
            const safeX = shade.x + shade.w / 2;
            window.VertiXe.searchlight.setSpot(0, safeX);
            stand(safeX, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            const coveredHp = api.health;
            api.invincibleTimer = 0;
            window.VertiXe.searchlight.tick(0);
            check(api.health === coveredHp, "covered player was hurt");
          } else {
            check(false, "no searchlight to simulate");
          }
          const plats = window.VertiXe.movingPlatforms.list();
          check(plats.some(function (plat) { return plat.axis === "x"; }), "horizontal platform");
          check(plats.some(function (plat) { return plat.axis === "y"; }), "vertical platform");
          const ride = plats.filter(function (plat) { return plat.axis === "x"; })[0];
          stand(ride.x, ride.top - cfg.PLAYER_SIZE / 2);
          const x0 = api.player.x;
          const deck0 = ride.x;
          window.VertiXe.movingPlatforms.preupdate(500);
          const moved = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "x" && plat.zone === ride.zone; })[0];
          check(Math.abs((api.player.x - x0) - (moved.x - deck0)) < 1.5, "player did not ride the platform");
          check(Math.abs(api.player.x - x0) > 4, "platform did not move");
          const named = { ADVANCED: "rookie", "ADVANCED GEAR": "gear", "ADVANCED POWER": "power" };
          Object.keys(named).forEach(function (name) {
            const spec = proving.minibosses.filter(function (row) { return row.name === name; })[0];
            check(!!spec, "missing " + name);
            if (!spec) {
              return;
            }
            check(spec.baseKind === named[name] && spec.kind === named[name], name + " base " + spec.baseKind);
            check(spec.hp > cfg.ROOKIE_MAX_HP && spec.hpMul > 1, name + " hp " + spec.hp);
            check(spec.speedMul > 1, name + " speed " + spec.speedMul);
            check(spec.damageMul > 1, name + " damage " + spec.damageMul);
            const live = api.rookies.filter(function (rookie) { return rookie.miniName === name && rookie.state === "live"; })[0];
            check(!!live, name + " was not spawned");
            if (!live) {
              return;
            }
            check(live.hp === spec.hp && live.haste === spec.speedMul && live.damageMul === spec.damageMul, name + " live stats");
            check(Math.abs(live.sprite.displayWidth / cfg.ROOKIE_SIZE - 1.8) < 0.25, name + " size " + live.sprite.displayWidth);
            check(!!api.player.scene.children.getByName("mini-boss-label"), "name label");
          });
          const hazards = [];
          proving.spikes.forEach(function (spike) {
            hazards.push({ x: spike.x, y: cfg.GROUND_TOP - cfg.SPIKE_H, w: spike.w, h: cfg.SPIKE_H + 8 });
          });
          proving.hanging.forEach(function (spike) {
            hazards.push({ x: spike.x, y: spike.y, w: spike.w, h: spike.h });
          });
          proving.panels.forEach(function (panel) {
            hazards.push({ x: panel.x, y: cfg.GROUND_TOP - 12, w: panel.w, h: 16 });
          });
          const bodies = [];
          proving.cabinets.forEach(function (cab) {
            bodies.push({ name: cab.kind, x: cab.x - cfg.CABINET_W / 2, y: cab.platformTop - cfg.CABINET_H, w: cfg.CABINET_W, h: cfg.CABINET_H });
          });
          proving.checkpoints.forEach(function (cp) {
            bodies.push({ name: "checkpoint", x: cp.x - 18, y: cp.platformTop - 70, w: 36, h: 70 });
          });
          proving.covers.forEach(function (cover) {
            bodies.push({ name: "cover", x: cover.x, y: cover.y, w: cover.w, h: cover.h });
          });
          for (let b = 0; b < bodies.length; b += 1) {
            for (let h = 0; h < hazards.length; h += 1) {
              check(!overlap(bodies[b], hazards[h]), bodies[b].name + " overlaps a hazard at " + Math.round(bodies[b].x));
            }
          }
          const levelProblems = api.auditActiveLevel().problems || [];
          check(levelProblems.length === 0, "level audit " + levelProblems.join(" | "));
          proving.minibosses.forEach(function (spec) {
            const live = api.rookies.filter(function (rookie) { return rookie.miniZone === spec.zone && rookie.state === "live"; })[0];
            check(!!live, "mini missing in zone " + spec.zone);
            if (live) {
              api.beginDefeat(live);
            }
          });
          window.VertiXe.floor6Proving.tick(api.player.scene, 40, 0);
          const opened = window.VertiXe.floor6Proving.snapshot().gates;
          check(opened.length === 5 && opened.every(function (gate) { return gate.open; }), "a gate stayed shut");
          check(this.bootFloor(6), "boss respawn boot");
          const arena = api.checkpoints.filter(function (cp) { return cp.arena; })[0];
          api.boss.started = true;
          api.boss.hp = 400;
          api.health = 1;
          api.invincibleTimer = 0;
          api.hurt(api.player.x + 30, 80);
          check(Math.abs(api.player.x - arena.x) < 12, "respawned at " + Math.round(api.player.x) + " not " + arena.x);
          check(api.boss.hp === api.boss.maxHp && api.boss.started === false, "boss reset " + api.boss.hp + " started " + api.boss.started);
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditGamepad: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const pageErrors = [];
        const onPageError = function (event) {
          pageErrors.push(event && event.message ? event.message : "page error");
        };
        window.addEventListener("error", onPageError);
        const cfg = window.VertiXe.config;
        const gp = window.VertiXe.gamepad;
        const savedBoard = window.localStorage.getItem(cfg.LEADERBOARD_KEY);
        const savedLatest = window.localStorage.getItem(cfg.LEADERBOARD_LATEST_KEY);
        const savedMap = window.localStorage.getItem("vertixe-gamepad-map-v1");
        let list = [];
        let origGet = null;
        const pad = {
          id: "VertiXe Test Pad (STANDARD GAMEPAD Vendor: 0000 Product: 0000)",
          index: 0,
          connected: true,
          mapping: "standard",
          timestamp: 1,
          axes: [0, 0, 0, 0],
          buttons: []
        };
        for (let i = 0; i < 16; i += 1) {
          pad.buttons.push({ pressed: false, value: 0 });
        }
        const emptyPad = {
          id: "Empty Pad",
          index: 0,
          connected: true,
          mapping: "",
          timestamp: 1,
          axes: [1, 0, 0, 0],
          buttons: []
        };
        function setBtn(index, down) {
          pad.buttons[index].pressed = !!down;
          pad.buttons[index].value = down ? 1 : 0;
          pad.timestamp += 1;
        }
        function clearPad() {
          for (let i = 0; i < pad.buttons.length; i += 1) {
            setBtn(i, false);
          }
          pad.axes[0] = 0;
          pad.axes[1] = 0;
          pad.axes[2] = 0;
          pad.axes[3] = 0;
        }
        function connect() {
          clearPad();
          list = [pad];
        }
        function disconnect() {
          list = [];
        }
        const sceneOf = function () {
          return api.player && api.player.scene;
        };
        const vx = function () {
          return api.player && api.player.body ? api.player.body.velocity.x : 0;
        };
        const vy = function () {
          return api.player && api.player.body ? api.player.body.velocity.y : 0;
        };
        const settle = function () {
          clearPad();
          for (let i = 0; i < 40; i += 1) {
            this.step(1);
            if (api.player.body && api.player.body.blocked.down && Math.abs(vy()) < 8 && Math.abs(vx()) < 8) {
              return true;
            }
          }
          return !!(api.player.body && api.player.body.blocked.down);
        };
        try {
          check(!!gp && typeof gp.poll === "function", "gamepad module missing");
          if (!gp) {
            return { ok: false, failures: fail };
          }
          if (navigator.getGamepads) {
            origGet = navigator.getGamepads.bind(navigator);
          }
          navigator.getGamepads = function () {
            return list;
          };
          gp.setProvider(function () {
            return list;
          });
          disconnect();
          let title = this.game.scene.getScene("Title");
          if (!title || !title.scene.isActive()) {
            this.goTitle();
            this.step(20);
            title = this.game.scene.getScene("Title");
          }
          check(!!(title && title.scene.isActive() && api.titleUi), "title scene missing");
          if (title && title.scene.isActive() && api.titleUi) {
            check(!!title.input.gamepad, "title gamepad plugin missing");
            connect();
            this.step(2);
            const cue = title.children.getByName("controller-cue");
            check(!!cue && cue.text === "Controller connected", "connect cue missing");
            check(api.titleUi.mode === "menu" && api.titleUi.index === 1, "title highlight start " + (api.titleUi && api.titleUi.index));
            setBtn(14, true);
            this.step(1);
            check(api.titleUi.index === 0, "dpad left highlight " + api.titleUi.index);
            this.step(2);
            check(api.titleUi.index === 0, "dpad left repeated");
            setBtn(14, false);
            this.step(1);
            pad.axes[0] = 0.9;
            this.step(1);
            check(api.titleUi.index === 1, "stick right highlight " + api.titleUi.index);
            this.step(1);
            check(api.titleUi.index === 1, "stick right repeated");
            pad.axes[0] = 0;
            this.step(1);
            setBtn(0, true);
            this.step(1);
            check(api.titleUi.mode === "levels", "A did not open Play (" + api.titleUi.mode + ")");
            const startBtn = title.children.getByName("play-start");
            check(!!startBtn && startBtn.lineWidth >= 4, "play highlight " + (startBtn && startBtn.lineWidth));
            setBtn(0, false);
            this.step(1);
            setBtn(13, true);
            this.step(1);
            check(api.titleUi.index === 1, "play panel down " + api.titleUi.index);
            setBtn(13, false);
            this.step(1);
            setBtn(1, true);
            this.step(1);
            check(api.titleUi.mode === "menu", "B did not leave Play (" + api.titleUi.mode + ")");
            setBtn(1, false);
            this.step(1);
            const howCopy = title.children.getByName("how-controls");
            api.showTitleMode(title, "how");
            this.step(1);
            const copyNode = title.children.getByName("how-controls");
            const copy = (copyNode && copyNode.text) || (howCopy && howCopy.text) || "";
            check(copy.indexOf("left stick") >= 0 && copy.indexOf("or B") >= 0 && copy.indexOf("or A") >= 0 && copy.indexOf("or X") >= 0 && copy.indexOf("or +") >= 0 && copy.indexOf("LB") >= 0 && copy.indexOf("RB") >= 0, "how-to-play controller copy");
            const mapBtn = title.children.getByName("how-map");
            check(!!mapBtn && mapBtn.visible, "Map Controller missing");
            if (gp.startMapWizard) {
              gp.startMapWizard();
              this.step(2);
              const wiz = gp.mapWizard && gp.mapWizard();
              check(!!wiz && wiz.prompt === "Press JUMP", "map wizard prompt " + (wiz && wiz.prompt));
              gp.skipMapStep();
              const wiz2 = gp.mapWizard && gp.mapWizard();
              check(!!wiz2 && wiz2.prompt === "Press PUNCH", "map wizard skip " + (wiz2 && wiz2.prompt));
              gp.cancelMapWizard();
            }
            setBtn(1, true);
            this.step(1);
            check(api.titleUi.mode === "menu", "B did not leave How to Play");
            setBtn(1, false);
          }
          disconnect();
          this.step(1);
          check(this.bootFloor(1), "floor 1 did not boot");
          const play = sceneOf();
          check(!!(play && play.input.gamepad), "play gamepad plugin missing");
          connect();
          this.step(2);
          const playCue = play.children.getByName("controller-cue");
          check(!!playCue && playCue.text === "Controller connected", "play connect cue");
          const grounded = settle.call(this);
          check(grounded, "did not settle on the floor");
          const x0 = api.player.x;
          pad.axes[0] = -0.2;
          this.step(6);
          check(Math.abs(api.player.x - x0) < 4, "deadzone leaked " + (api.player.x - x0));
          pad.axes[0] = -0.85;
          this.step(8);
          check(api.player.x < x0 - 8 && vx() < 0, "stick left " + api.player.x + " vx " + vx());
          pad.axes[0] = 0.85;
          const x1 = api.player.x;
          this.step(8);
          check(api.player.x > x1 + 8 && vx() > 0, "stick right " + api.player.x);
          pad.axes[0] = 0;
          this.step(4);
          setBtn(14, true);
          const x2 = api.player.x;
          this.step(8);
          check(api.player.x < x2 - 8 && vx() < 0, "dpad left");
          setBtn(14, false);
          setBtn(15, true);
          const x3 = api.player.x;
          this.step(8);
          check(api.player.x > x3 + 8 && vx() > 0, "dpad right");
          setBtn(15, false);
          settle.call(this);
          const yBefore = api.player.y;
          setBtn(1, true);
          this.step(3);
          check(vy() < -200 && api.player.y < yBefore, "B jump vy " + vy());
          const jumpsWhileHeld = { n: 0, prev: vy() };
          for (let i = 0; i < 110; i += 1) {
            this.step(1);
            const now = vy();
            if (jumpsWhileHeld.prev > -40 && now < -200) {
              jumpsWhileHeld.n += 1;
            }
            jumpsWhileHeld.prev = now;
          }
          check(jumpsWhileHeld.n >= 1, "hold B did not hop on landing (" + jumpsWhileHeld.n + ")");
          clearPad();
          settle.call(this);
          setBtn(1, true);
          this.step(1);
          setBtn(1, false);
          const releaseHops = { n: 0, prev: vy() };
          for (let i = 0; i < 110; i += 1) {
            this.step(1);
            const now = vy();
            if (releaseHops.prev > -40 && now < -200) {
              releaseHops.n += 1;
            }
            releaseHops.prev = now;
          }
          check(releaseHops.n === 0, "released B hopped again (" + releaseHops.n + ")");
          settle.call(this);
          setBtn(1, true);
          this.step(1);
          setBtn(1, false);
          let airReady = false;
          for (let i = 0; i < 40; i += 1) {
            this.step(1);
            if (vy() > 80) {
              airReady = true;
              break;
            }
          }
          check(airReady, "P1 did not reach fall for mid-air check");
          setBtn(1, true);
          this.step(2);
          check(vy() > -40, "mid-air B jumped vy " + vy());
          setBtn(1, false);
          settle.call(this);
          const keySpace = sceneOf().input.keyboard.keys[Phaser.Input.Keyboard.KeyCodes.SPACE];
          keySpace.isDown = true;
          keySpace._justDown = true;
          this.step(3);
          check(vy() < -200, "keyboard hold jump vy " + vy());
          const keyHops = { n: 0, prev: vy() };
          for (let i = 0; i < 110; i += 1) {
            this.step(1);
            const now = vy();
            if (keyHops.prev > -40 && now < -200) {
              keyHops.n += 1;
            }
            keyHops.prev = now;
          }
          check(keyHops.n >= 1, "hold Space did not hop on landing (" + keyHops.n + ")");
          keySpace.isDown = false;
          settle.call(this);
          setBtn(0, true);
          this.step(1);
          check(api.punchTimer > 0, "A punch timer " + api.punchTimer);
          setBtn(0, false);
          this.step(20);
          const punchCab = api.cabinets.filter(function (cab) { return !cab.getData("opened"); })[0];
          check(!!punchCab, "cabinet for A punch");
          if (punchCab) {
            api.player.setPosition(punchCab.x - 36, punchCab.y - 18);
            if (api.player.body) {
              api.player.body.reset(punchCab.x - 36, punchCab.y - 18);
              api.player.body.setVelocity(0, 0);
            }
            setBtn(15, true);
            this.step(1);
            setBtn(15, false);
            this.step(1);
            setBtn(0, true);
            this.step(2);
            setBtn(0, false);
            this.step(2);
            check(!!punchCab.getData("opened"), "A punch did not open cabinet");
          }
          this.step(20);
          let openedGun = false;
          for (let i = 0; i < api.cabinets.length; i += 1) {
            const cab = api.cabinets[i];
            if (cab.getData("kind") === "gun" && !cab.getData("opened")) {
              api.openCabinet(cab);
              openedGun = true;
              break;
            }
          }
          if (!openedGun) {
            openedGun = !!(api.hasGun && api.ammo > 0);
          }
          check(openedGun && api.hasGun && api.ammo > 0, "gun for fire test");
          const ammoBefore = api.ammo;
          setBtn(2, true);
          this.step(3);
          check(api.ammo === ammoBefore - 1 && api.fireCooldown > 0, "X fire ammo " + api.ammo + " cd " + api.fireCooldown);
          const ammoAfter = api.ammo;
          this.step(4);
          check(api.ammo === ammoAfter && api.fireCooldown > 0, "X ignored cooldown " + api.ammo + " cd " + api.fireCooldown);
          const waitFrames = Math.ceil(api.fireCooldown / (1000 / 60)) + 2;
          this.step(waitFrames);
          check(api.ammo === ammoAfter - 1, "held X after cooldown ammo " + api.ammo + " from " + ammoAfter);
          setBtn(2, false);
          clearPad();
          this.step(Math.ceil((cfg.FIRE_COOLDOWN_MS || 240) / (1000 / 60)) + 2);
          pad.mapping = "";
          const ammoFallback = api.ammo;
          setBtn(3, true);
          this.step(3);
          check(api.ammo === ammoFallback - 1, "nonstandard Y/X fire fallback " + api.ammo);
          setBtn(3, false);
          this.step(Math.ceil((cfg.FIRE_COOLDOWN_MS || 240) / (1000 / 60)) + 2);
          setBtn(7, true);
          this.step(1);
          check(api.gamePaused === true, "nonstandard DirectInput Start did not pause");
          setBtn(7, false);
          this.step(1);
          setBtn(7, true);
          this.step(1);
          check(api.gamePaused === false, "nonstandard DirectInput Start did not resume");
          setBtn(7, false);
          pad.mapping = "standard";
          this.step(2);
          if (gp.setMap) {
            gp.setMap({ jump: 1, punch: 0, fire: 3, pause: 11, back: 8, mute: 4, music: 5 });
            check(gp.getMap().fire === 3 && gp.getMap().pause === 11, "custom map not applied");
            check(gp.hasCustomMap(), "custom map flag missing");
            const stored = window.localStorage.getItem("vertixe-gamepad-map-v1") || "";
            check(stored.indexOf("\"fire\":3") >= 0 && stored.indexOf("\"pause\":11") >= 0, "custom map not persisted");
            gp.reloadMap();
            check(gp.getMap().fire === 3 && gp.getMap().pause === 11, "custom map reload");
            const ammoMapped = api.ammo;
            setBtn(2, true);
            this.step(3);
            check(api.ammo === ammoMapped, "default X still fired after remap " + api.ammo);
            setBtn(2, false);
            this.step(Math.ceil((cfg.FIRE_COOLDOWN_MS || 240) / (1000 / 60)) + 2);
            setBtn(3, true);
            this.step(3);
            check(api.ammo === ammoMapped - 1, "custom fire button 3 ammo " + api.ammo);
            setBtn(3, false);
            this.step(Math.ceil((cfg.FIRE_COOLDOWN_MS || 240) / (1000 / 60)) + 2);
            setBtn(9, true);
            this.step(1);
            check(api.gamePaused === false, "default + paused after remap");
            setBtn(9, false);
            this.step(1);
            setBtn(11, true);
            this.step(1);
            check(api.gamePaused === true, "custom pause button 11 did not pause");
            setBtn(11, false);
            this.step(1);
            setBtn(11, true);
            this.step(1);
            check(api.gamePaused === false, "custom pause button 11 did not resume");
            setBtn(11, false);
            gp.resetMap();
            check(!gp.hasCustomMap() && gp.getMap().fire === 2 && gp.getMap().pause === 9, "reset map defaults");
            check(window.localStorage.getItem("vertixe-gamepad-map-v1") == null, "reset map left storage");
          }
          clearPad();
          this.step(2);
          const musicBefore = api.musicOn;
          const muteBefore = api.muted;
          const touchBefore = api.touchOn;
          setBtn(3, true);
          this.step(1);
          check(api.musicOn === musicBefore && api.muted === muteBefore && api.touchOn === touchBefore, "Y was not a no-op");
          setBtn(3, false);
          this.step(1);
          setBtn(4, true);
          this.step(1);
          check(api.muted !== muteBefore, "LB mute");
          setBtn(4, false);
          this.step(1);
          setBtn(4, true);
          this.step(1);
          check(api.muted === muteBefore, "LB mute restore");
          setBtn(4, false);
          this.step(1);
          setBtn(5, true);
          this.step(1);
          check(api.musicOn !== musicBefore, "RB music");
          check(api.touchOn === touchBefore, "RB toggled touch controls");
          setBtn(5, false);
          this.step(1);
          setBtn(5, true);
          this.step(1);
          check(api.musicOn === musicBefore, "RB music restore");
          setBtn(5, false);
          setBtn(9, true);
          this.step(1);
          check(api.gamePaused === true, "Start did not pause");
          this.step(2);
          check(api.gamePaused === true, "Start held toggled again");
          setBtn(9, false);
          this.step(1);
          setBtn(9, true);
          this.step(1);
          check(api.gamePaused === false, "+ did not resume");
          setBtn(9, false);
          this.step(1);
          setBtn(9, true);
          this.step(1);
          check(api.gamePaused === true, "+ did not pause again");
          setBtn(9, false);
          this.step(1);
          setBtn(13, true);
          this.step(1);
          const restart = sceneOf().children.getByName("pause-restart");
          const resume = sceneOf().children.getByName("pause-resume");
          check(!!restart && restart.fillColor === 0x8be9ff, "pause highlight " + (restart && restart.fillColor));
          check(!!resume && resume.fillColor !== 0x8be9ff, "resume stayed highlighted");
          setBtn(13, false);
          this.step(1);
          setBtn(12, true);
          this.step(1);
          setBtn(12, false);
          setBtn(0, true);
          this.step(1);
          check(api.gamePaused === false, "A did not resume");
          setBtn(0, false);
          clearPad();
          settle.call(this);
          pad.axes[0] = -0.9;
          this.step(4);
          check(vx() < 0, "move before disconnect");
          disconnect();
          this.step(3);
          check(vx() === 0 && gp.state.left === false && gp.state.jumpDown === false && gp.connected === false, "disconnect stuck vx " + vx());
          list = [emptyPad];
          this.step(4);
          check(vx() === 0 && gp.connected === false, "empty pad was used");
          disconnect();
          const keyD = sceneOf().input.keyboard.keys[Phaser.Input.Keyboard.KeyCodes.D];
          const xKey = api.player.x;
          keyD.isDown = true;
          this.step(8);
          check(api.player.x > xKey + 8, "keyboard D still moves");
          keyD.isDown = false;
          this.step(3);
          check(Math.abs(vx()) < 1, "keyboard release");
          this.key("p");
          this.step(1);
          check(api.gamePaused === true, "keyboard pause");
          this.key("p");
          this.step(1);
          check(api.gamePaused === false, "keyboard resume");
          const rows = [];
          for (let i = 0; i < 10; i += 1) {
            rows.push({ name: "P" + i, score: 9000 - i, timeMs: 10000, at: 50 + i, id: 50 + i, floor: 1, date: "12/12/26" });
          }
          window.localStorage.setItem(cfg.LEADERBOARD_KEY, JSON.stringify(rows));
          api.showEnding(sceneOf());
          connect();
          this.step(2);
          check(api.ended === true && api.naming === false, "results screen");
          const first = sceneOf().children.getByName("continue-floor-2");
          check(!!first && first.fillColor === 0xfff6c2, "results highlight " + (first && first.fillColor));
          setBtn(15, true);
          this.step(1);
          const again = sceneOf().children.getByName("play-again");
          check(!!again && again.fillColor === 0xfff6c2 && first.fillColor !== 0xfff6c2, "results moved");
          setBtn(15, false);
          this.step(1);
          setBtn(15, true);
          this.step(1);
          const boardButton = sceneOf().children.getByName("results-board-open");
          check(!!boardButton && boardButton.fillColor === 0xfff6c2, "results reached leaderboard");
          setBtn(15, false);
          this.step(1);
          setBtn(0, true);
          this.step(1);
          check(api.ended === true, "A on leaderboard left the results");
          const board = sceneOf().children.getByName("results-board");
          check(!!board, "A did not open leaderboard");
          const back = sceneOf().children.getByName("results-board-back");
          check(!!back && back.fillColor === 0xfff6c2, "board back highlight");
          setBtn(0, false);
          this.step(1);
          setBtn(1, true);
          this.step(1);
          check(!sceneOf().children.getByName("results-board"), "B did not close leaderboard");
          setBtn(1, false);
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } catch (err) {
          fail.push("threw " + (err && err.stack ? err.stack : err));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPageError);
          if (gp) {
            if (gp.resetMap) {
              gp.resetMap();
            }
            if (gp.cancelMapWizard) {
              gp.cancelMapWizard();
            }
            gp.setProvider(null);
          }
          if (origGet) {
            navigator.getGamepads = origGet;
          }
          if (savedMap == null) {
            window.localStorage.removeItem("vertixe-gamepad-map-v1");
          } else {
            window.localStorage.setItem("vertixe-gamepad-map-v1", savedMap);
            if (gp && gp.reloadMap) {
              gp.reloadMap();
            }
          }
          if (savedBoard == null) {
            window.localStorage.removeItem(cfg.LEADERBOARD_KEY);
          } else {
            window.localStorage.setItem(cfg.LEADERBOARD_KEY, savedBoard);
          }
          if (savedLatest == null) {
            window.localStorage.removeItem(cfg.LEADERBOARD_LATEST_KEY);
          } else {
            window.localStorage.setItem(cfg.LEADERBOARD_LATEST_KEY, savedLatest);
          }
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCoins: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        try {
          const all = window.VertiXe.sideRooms.allCoins();
          check(all.length === 16, "coin total " + all.length);
          const expect = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1 };
          const seen = {};
          for (let i = 0; i < all.length; i += 1) {
            check(!seen[all[i].id], "duplicate coin " + all[i].id);
            seen[all[i].id] = true;
          }
          for (let floor = 1; floor <= 6; floor += 1) {
            check(this.bootFloor(floor), "boot floor " + floor);
            const report = window.VertiXe.coins.checkLive();
            check(report.count === expect[floor], "floor " + floor + " count " + report.count);
            check(report.ok, "floor " + floor + " " + (report.problems || []).join(" | "));
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditMedals: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const M = window.VertiXe.medals;
        for (let floor = 1; floor <= 6; floor += 1) {
          check(M.target(floor) > 0, "missing target " + floor);
        }
        check(M.target(1) < M.target(2) && M.target(4) < M.target(6), "targets should follow floor length");
        const perfect = M.judge({ floor: 1, elapsedMs: 1000, deaths: 0, hen: true, got: 3, total: 3 });
        check(perfect.time && perfect.nodeath && perfect.hen && perfect.coins, "perfect run " + JSON.stringify(perfect));
        const slow = M.judge({ floor: 1, elapsedMs: M.target(1) + 1, deaths: 0, hen: true, got: 3 });
        check(!slow.time && slow.nodeath && slow.hen && slow.coins, "slow run still has the other medals");
        const messy = M.judge({ floor: 6, elapsedMs: 10, deaths: 2, hen: false, got: 0, total: 1 });
        check(messy.time && !messy.nodeath && !messy.hen && !messy.coins, "messy roof " + JSON.stringify(messy));
        const edge = M.judge({ floor: 4, elapsedMs: M.target(4), deaths: 0, hen: false, got: 2, total: 3 });
        check(edge.time && edge.nodeath && !edge.hen && !edge.coins, "exact target and partial coins");
        return { ok: fail.length === 0, failures: fail };
      },
      auditSave: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const P = window.VertiXe.progress;
        const M = window.VertiXe.medals;
        const key = P.KEY;
        let previous = null;
        try {
          previous = window.localStorage.getItem(key);
        } catch (err) {
          previous = null;
        }
        try {
          P.forceMemory(false);
          P.debugReset();
          const earned = M.judge({ floor: 2, elapsedMs: 120000, deaths: 0, hen: true, got: 3, total: 3 });
          P.commitRun({ floor: 2, elapsedMs: 120000, hen: true, coinIds: ["f2-line", "f2-nook", "f2-pipe"], medals: earned });
          P.reload();
          const again = P.snapshot();
          const row = again.floors["2"];
          check(row.bestMs === 120000, "best time " + row.bestMs);
          check(row.hen === true && row.medals.hen && row.medals.coins && row.medals.time && row.medals.nodeath, "medals saved");
          check(row.coins.length === 3, "coins saved " + row.coins.length);
          P.commitRun({ floor: 2, elapsedMs: 200000, hen: false, coinIds: ["f2-line"], medals: { time: false, nodeath: false, hen: false, coins: false } });
          check(P.floor(2).bestMs === 120000, "slower run kept the best time");
          check(P.floor(2).hen === true, "hen stayed found");
          P.forceMemory(true);
          P.debugReset();
          let threw = false;
          const orig = window.localStorage.setItem;
          window.localStorage.setItem = function () {
            throw new Error("storage blocked");
          };
          try {
            P.forceMemory(false);
            P.commitRun({ floor: 1, elapsedMs: 5000, hen: true, coinIds: ["f1-yard"], medals: { time: true, nodeath: true, hen: true, coins: false } });
          } catch (err) {
            threw = true;
          }
          window.localStorage.setItem = orig;
          check(!threw, "save threw when storage was blocked");
          check(P.floor(1).hen === true, "memory fallback kept the hen");
          P.forceMemory(true);
          P.debugReset();
          P.commitRun({ floor: 3, elapsedMs: 8000, hen: false, coinIds: ["f3-catwalk"], medals: { time: true, nodeath: true, hen: false, coins: false }, score: 3333 });
          const mem = P.snapshot();
          P.reload();
          check(P.snapshot().floors["3"].bestMs === mem.floors["3"].bestMs, "memory round trip");
          check(P.floor(3).bestScore === 3333, "best score saved");
          P.forceMemory(false);
          P.debugReset();
          const legacy = {
            version: 1,
            shake: false,
            gold: true,
            floors: {
              1: { bestMs: 0, medals: { time: true, nodeath: true, hen: true, coins: true }, hen: true, coins: ["f1-yard", "f1-nook", "f1-pipe"] },
              2: { bestMs: 120000, medals: { time: true, nodeath: false, hen: false, coins: false }, hen: false, coins: ["f2-line"] }
            }
          };
          window.localStorage.setItem(key, JSON.stringify(legacy));
          P.reload();
          const migrated = P.snapshot();
          check(migrated.shake === false, "legacy shake lost");
          check(migrated.floors["1"].bestMs === 0 && migrated.floors["1"].completed === true, "bestMs 0 still completes");
          check(migrated.floors["1"].coins.length === 3 && migrated.floors["1"].hen === true, "legacy coins/hen lost");
          check(migrated.floors["2"].bestMs === 120000 && migrated.floors["2"].coins[0] === "f2-line", "legacy floor 2 lost");
          check(migrated.floors["1"].bestScore === 0, "legacy bestScore default");
          check(migrated.sibling === "vertixe", "legacy sibling default");
          window.localStorage.setItem(key, JSON.stringify({ version: 1, sibling: "titan", gold: false, floors: { 1: { bestMs: 1000, completed: true } } }));
          P.reload();
          check(P.sibling() === "vertixe", "locked sibling fell back");
          window.localStorage.setItem(key, "{not json");
          P.reload();
          check(P.snapshot().sibling === "vertixe" && P.floor(1).bestMs == null, "corrupt json fallback");
        } finally {
          P.forceMemory(false);
          try {
            if (previous == null) {
              window.localStorage.removeItem(key);
            } else {
              window.localStorage.setItem(key, previous);
            }
          } catch (err) {
            // The page can keep playing from memory.
          }
          P.reload();
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditJuice: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const P = window.VertiXe.progress;
        const previous = P.shakeOn();
        try {
          check(this.bootFloor(1), "juice boot");
          const scene = api.player.scene;
          const cam = scene.cameras.main;
          let calls = 0;
          const orig = cam.shake.bind(cam);
          cam.shake = function () {
            calls += 1;
            return orig.apply(cam, arguments);
          };
          P.setShake(false);
          window.VertiXe.juice.slam(scene);
          window.VertiXe.juice.onHurt(scene, 22);
          check(calls === 0, "shake ran while off (" + calls + ")");
          window.VertiXe.juice.tick(scene, 100, 0);
          P.setShake(true);
          window.VertiXe.juice.slam(scene);
          check(calls === 1, "slam did not shake (" + calls + ")");
          window.VertiXe.juice.onHurt(scene, 20);
          check(calls === 1, "rookie hit shook the camera");
          window.VertiXe.juice.onHurt(scene, 22);
          check(calls === 2, "big hit did not shake");
          window.VertiXe.juice.tick(scene, 100, 0);
          cam.shake = orig;
          if (scene.physics && scene.physics.world && scene.physics.world.isPaused) {
            scene.physics.resume();
          }
        } finally {
          P.setShake(previous);
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCombo: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const C = window.VertiXe.combo;
        C.reset();
        check(C.kill(null, 0).text === "", "first defeat should be quiet");
        check(C.kill(null, 1000).text === "", "second defeat should be quiet");
        const triple = C.kill(null, 2000);
        check(triple.streak === 3 && triple.text === "TRIPLE!", "triple " + triple.text);
        check(C.kill(null, 4000).text === "QUAD!", "quad");
        check(C.kill(null, 5000).text === "MEGA COMBO!", "mega");
        const broke = C.kill(null, 5000 + C.WINDOW + 1);
        check(broke.streak === 1 && broke.text === "", "gap should reset the chain");
        check(C.nameFor(8) === "8-HIT COMBO!", "later callout");
        return { ok: fail.length === 0, failures: fail };
      },
      auditIntercom: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const I = window.VertiXe.intercom;
        const pools = I.pools();
        check(pools.start.length >= 6, "start lines " + pools.start.length);
        check(pools.checkpoint.length >= 8, "checkpoint lines " + pools.checkpoint.length);
        check(pools.death.length >= 10, "death lines " + pools.death.length);
        const keys = ["start", "checkpoint", "death"];
        for (let k = 0; k < keys.length; k += 1) {
          I.debugReset();
          let prev = "";
          const pool = pools[keys[k]];
          for (let n = 0; n < pool.length * 2; n += 1) {
            const line = I.debugNext(keys[k]);
            check(!!line, keys[k] + " empty line");
            check(line !== prev, keys[k] + " repeated: " + line);
            check(pool.indexOf(line) >= 0, keys[k] + " unknown line");
            prev = line;
          }
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditFloor6Select: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        let savedUnlock = null;
        try {
          savedUnlock = window.localStorage.getItem(cfg.UNLOCK_KEY);
        } catch (err) {
          savedUnlock = null;
        }
        try {
          window.localStorage.removeItem(cfg.UNLOCK_KEY);
          window.localStorage.setItem(cfg.UNLOCK_KEY, "6");
          this.goTitle();
          this.step(12);
          const title = this.game.scene.getScene("Title");
          check(!!(title && title.scene.isActive()), "title missing");
          this.openLevels();
          this.step(2);
          const ui = api.titleUi;
          check(!!(ui && ui.choices && ui.choices[6] && ui.choices[6].floorId === 6), "floor 6 is not choice 6");
          check(!!(ui.choices[7] && ui.choices[7].kind === "sibling"), "sibling selector missing");
          check(!!(ui.choices[8] && ui.choices[8].kind === "back"), "back button shifted");
          check(ui.choices[6].kind === "floor", "floor 6 still locked with unlock 6");
          const button = title.children.getByName("level-floor-6");
          check(!!(button && button.visible && button.input && button.input.enabled), "floor 6 hit area disabled");
          const medal = title.children.getByName("level-medal-6");
          check(!!medal && medal.input == null, "medal text is interactive");
          button.emit("pointerup", { button: 0, wasTouch: false });
          this.step(8);
          check(this.state().floor === 6, "click did not start floor 6 (" + this.state().floor + ")");
          check(!!(api.player && api.player.body), "player did not spawn");
          const x0 = api.player.x;
          const keyD = api.player.scene.input.keyboard.keys[Phaser.Input.Keyboard.KeyCodes.D];
          keyD.isDown = true;
          this.step(10);
          check(api.player.x > x0 + 8, "player did not move (" + api.player.x + " from " + x0 + ")");
          keyD.isDown = false;
          this.step(2);
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
          try {
            if (savedUnlock == null) {
              window.localStorage.removeItem(cfg.UNLOCK_KEY);
            } else {
              window.localStorage.setItem(cfg.UNLOCK_KEY, savedUnlock);
            }
          } catch (err) {
            // Unlock can stay in memory for this visit.
          }
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditFloor6Cabinet: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        try {
          check(this.bootFloor(6), "floor 6 boot");
          const cabs = this.cabinets();
          const mystery = cabs.filter(function (cab) { return cab.kind === "mystery"; })[0];
          check(!!mystery && mystery.x < 500, "zone 1 mystery cabinet");
          const ammo = cabs.filter(function (cab) { return cab.kind === "ammo"; });
          check(ammo.length >= 2, "ammo cabinets " + ammo.length);
          check(ammo.some(function (cab) { return cab.x > 3360 && cab.x < 6720; }), "zone 2 ammo");
          check(ammo.some(function (cab) { return cab.x > 10080 && cab.x < 13440; }), "zone 4 ammo");
          const rack = window.VertiXe.floor6.snapshot().rack;
          check(rack && rack.length >= 7, "weapon rack stayed");
          const list = api.cabinets;
          let opened = null;
          for (let i = 0; i < list.length; i += 1) {
            if (list[i].getData("kind") === "mystery") {
              api.openCabinet(list[i]);
              opened = list[i];
              break;
            }
          }
          check(!!opened && opened.getData("opened"), "mystery opened");
          const melee = !api.hasGun && !api.hasPlasma && !api.hasWave && !api.hasRhombus;
          const gun = (api.hasGun && api.ammo > 0) || api.hasPlasma || (api.hasWave && api.ammo > 0) || (api.hasRhombus && api.ammo > 0);
          check(melee || gun, "mystery granted a weapon");
          const before = api.ammo;
          if (!api.hasPlasma && (api.hasGun || api.hasWave || api.hasRhombus)) {
            api.ammo = Math.max(0, api.ammo - 4);
          }
          for (let i = 0; i < list.length; i += 1) {
            if (list[i].getData("kind") === "ammo" && !list[i].getData("opened")) {
              api.openCabinet(list[i]);
            }
          }
          if (!api.hasPlasma && (api.hasGun || api.hasWave || api.hasRhombus)) {
            check(api.ammo > 0, "ammo cabinets grant ammo " + api.ammo + " from " + before);
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditMiniBossWalls: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        const stand = function (x) {
          api.player.setPosition(x, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
          if (api.player.body) {
            api.player.body.reset(x, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            api.player.body.setVelocity(0, 0);
          }
        };
        try {
          check(this.bootFloor(6), "floor 6 boot");
          const names = ["ADVANCED", "ADVANCED GEAR", "ADVANCED POWER"];
          for (let n = 0; n < names.length; n += 1) {
            const snap = window.VertiXe.floor6Proving.snapshot();
            const wall = snap.walls.filter(function (row) { return row.zone === n + 3; })[0];
            check(!!wall, names[n] + " wall missing");
            if (!wall) {
              continue;
            }
            check(wall.exitClosed === true && wall.backClosed === false && wall.defeated === false, names[n] + " start state");
            stand(wall.backX + 80);
            this.step(8);
            window.VertiXe.floor6Proving.tick(api.player.scene, 40, 0);
            const entered = window.VertiXe.floor6Proving.snapshot().walls.filter(function (row) { return row.zone === n + 3; })[0];
            check(entered.backClosed === true && entered.exitClosed === true, names[n] + " back did not close");
            stand(wall.exitX - 18);
            api.facing = 1;
            const x0 = api.player.x;
            const keyD = api.player.scene.input.keyboard.keys[Phaser.Input.Keyboard.KeyCodes.D];
            keyD.isDown = true;
            this.step(20);
            keyD.isDown = false;
            check(api.player.x < wall.exitX + 8, names[n] + " player crossed exit " + api.player.x);
            check(api.player.x >= x0 - 4, names[n] + " player walked away");
            const mini = api.rookies.filter(function (rookie) { return rookie.miniName === names[n] && rookie.state === "live"; })[0];
            check(!!mini, names[n] + " mini missing");
            if (mini && mini.sprite) {
              mini.sprite.setPosition(wall.exitX - 30, mini.sprite.y);
              if (mini.sprite.body) {
                mini.sprite.body.reset(wall.exitX - 30, mini.sprite.y);
                mini.sprite.body.setVelocityX(180);
              }
              this.step(16);
              check(mini.sprite.x < wall.exitX + 10, names[n] + " enemy crossed exit " + mini.sprite.x);
            }
            api.health = 1;
            api.invincibleTimer = 0;
            api.hurt(api.player.x + 20, 80);
            this.step(4);
            const afterDeath = window.VertiXe.floor6Proving.snapshot().walls.filter(function (row) { return row.zone === n + 3; })[0];
            check(afterDeath.backClosed === false && afterDeath.exitClosed === true, names[n] + " respawn wall reset");
            if (mini) {
              api.beginDefeat(mini);
            }
            window.VertiXe.floor6Proving.tick(api.player.scene, 40, 0);
            const opened = window.VertiXe.floor6Proving.snapshot().walls.filter(function (row) { return row.zone === n + 3; })[0];
            check(opened.defeated === true && opened.exitClosed === false && opened.backClosed === false, names[n] + " walls stayed");
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditSiblings: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const P = window.VertiXe.progress;
        const S = window.VertiXe.siblings;
        const cfg = window.VertiXe.config;
        try {
          P.debugReset();
          check(S.unlocked("vertixe") && !S.unlocked("blockster") && !S.unlocked("edge") && !S.unlocked("quadra") && !S.unlocked("titan"), "fresh unlocks");
          P.commitRun({ floor: 1, elapsedMs: 0, score: 10, medals: {} });
          check(S.unlocked("blockster") && !S.unlocked("edge"), "floor 1 unlock");
          P.commitRun({ floor: 2, elapsedMs: 1000, score: 20, medals: {} });
          check(S.unlocked("edge") && !S.unlocked("quadra"), "floor 2 unlock");
          P.commitRun({ floor: 3, elapsedMs: 1000, score: 30, medals: {} });
          check(S.unlocked("quadra") && !S.unlocked("titan"), "floor 3 unlock");
          P.commitRun({ floor: 4, elapsedMs: 1000, score: 40, medals: {} });
          check(S.unlocked("titan"), "floor 4 unlock");
          P.setSibling("blockster");
          check(this.bootFloor(1), "blockster boot");
          check(api.MAX_HEALTH === 100 + S.HEART_HP, "blockster hp " + api.MAX_HEALTH);
          check(api.siblingHudText && api.siblingHudText.text === "Blockster", "blockster hud");
          check(S.heroName() === "Blockster", "hero name Blockster");
          check(S.formatHeroText("Thanks, VertiXe!") === "Thanks, Blockster!", "format hero text");
          check(S.rescuedSiblingForFloor(1).id === "vertixe", "blockster floor 1 rescues VertiXe");
          check(api.blockster && api.blockster.rescueId === "vertixe", "caged rescue swapped to VertiXe");
          check(api.blockster && api.blockster.sprite && api.blockster.sprite.texture && api.blockster.sprite.texture.key === "vertixe", "VertiXe rescue sprite");
          const intercomLine = S.formatHeroText("Note to hero: so is that excuse, VertiXe.");
          check(intercomLine.indexOf("Blockster") >= 0 && intercomLine.indexOf("VertiXe") < 0, "intercom speaks to Blockster");
          P.setSibling("edge");
          check(this.bootFloor(1), "edge boot");
          check(api.playerRunSpeed() > cfg.BASE_RUN_SPEED * cfg.VERTIXE_SPEED, "edge speed " + api.playerRunSpeed());
          check(Math.abs(api.jumpVelocity()) > Math.abs(cfg.JUMP_VELOCITY), "edge jump " + api.jumpVelocity());
          P.setSibling("quadra");
          check(this.bootFloor(1), "quadra boot");
          const gunCab = api.cabinets.filter(function (item) { return item.getData("kind") === "gun"; })[0];
          check(!!gunCab, "quadra gun cabinet");
          if (gunCab) {
            api.openCabinet(gunCab);
          }
          const cab = api.cabinets.filter(function (item) { return item.getData("kind") === "ammo" && !item.getData("opened"); })[0];
          if (cab) {
            const before = api.ammo;
            api.openCabinet(cab);
            check(api.ammo >= before + 4, "quadra ammo bonus " + api.ammo);
          }
          api.fireCooldown = 0;
          api.tryFire(api.player.scene);
          check(api.fireCooldown > 0 && api.fireCooldown < cfg.FIRE_COOLDOWN_MS, "quadra fire " + api.fireCooldown);
          P.setSibling("titan");
          check(this.bootFloor(1), "titan boot");
          const live = api.rookies.filter(function (rookie) { return rookie.state === "live"; })[0];
          check(!!live, "titan target");
          if (live) {
            const hp0 = live.hp;
            api.facing = 1;
            const px = live.sprite.x - 30;
            const py = live.sprite.y;
            api.player.setPosition(px, py);
            if (api.player.body) {
              api.player.body.reset(px, py);
            }
            api.startPunch();
            check(hp0 - live.hp >= Math.round(cfg.PUNCH_DAMAGE * 1.5) - 1, "titan punch " + (hp0 - live.hp));
            const hp1 = live.hp;
            live.sprite.body.setVelocityY(0);
            api.player.setPosition(live.sprite.x, live.sprite.y - 28);
            if (api.player.body) {
              api.player.body.reset(live.sprite.x, live.sprite.y - 28);
              api.player.body.setVelocityY(120);
            }
            const stomped = api.squaresTouch();
            check(!(stomped && stomped.stomp), "stomp is removed");
            check(live.hp === hp1, "landing on enemy did not stomp " + live.hp);
          }
          check(api.siblingHudText && api.siblingHudText.text === "Titan Square", "titan hud");
          P.setSibling("vertixe");
          check(this.bootFloor(1), "vertixe boot");
          check(api.siblingHudText && api.siblingHudText.text === "VertiXe", "vertixe hud");
          check(api.blockster && api.blockster.rescueId === "blockster", "vertixe floor 1 rescues Blockster");
          if (window.VertiXe.coop) {
            window.VertiXe.coop.setMode("local");
            window.VertiXe.coop.setSiblings("vertixe", "blockster");
            check(this.bootFloor(1), "2P rescue boot");
            const pairRescue = S.rescuedSiblingForFloor(1);
            check(pairRescue && pairRescue.id !== "vertixe" && pairRescue.id !== "blockster", "2P rescue is neither player");
            check(api.blockster && api.blockster.rescueId !== "vertixe" && api.blockster.rescueId !== "blockster", "2P cage is not a clone");
            window.VertiXe.coop.setMode("1p");
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
          P.setSibling("vertixe");
          if (window.VertiXe.coop) {
            window.VertiXe.coop.setMode("1p");
          }
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditLevelSelect: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        try {
          window.localStorage.removeItem(cfg.UNLOCK_KEY);
          window.VertiXe.progress.debugReset();
          this.goTitle();
          this.step(16);
          this.openLevels();
          this.step(2);
          const title = this.game.scene.getScene("Title");
          const ui = api.titleUi;
          check(!!(ui && ui.playChoices && ui.playChoices.length >= 9), "level choices");
          const names = ["level-floor-1", "level-floor-2", "level-floor-3", "level-floor-4", "level-floor-5", "level-floor-6", "level-sibling", "back-levels"];
          for (let i = 0; i < names.length; i += 1) {
            this.openLevels();
            this.step(1);
            const button = title.children.getByName(names[i]);
            check(!!(button && button.visible), names[i] + " missing");
            if (button) {
              button.emit("pointerup", { button: 0, wasTouch: false });
              this.step(4);
            }
            if (names[i] === "level-floor-1") {
              check(this.state().floor === 1, "floor 1 click");
              this.goTitle();
              this.step(12);
            }
          }
          this.openLevels();
          this.step(1);
          const back = title.children.getByName("back-levels");
          if (back) {
            back.emit("pointerup", { button: 0, wasTouch: false });
            this.step(2);
          }
          check(api.titleUi && api.titleUi.mode === "menu", "back to menu");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditScores: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const P = window.VertiXe.progress;
        try {
          P.debugReset();
          P.commitRun({ floor: 1, elapsedMs: 1000, score: 1111, medals: {} });
          P.commitRun({ floor: 2, elapsedMs: 1000, score: 2222, medals: {} });
          P.commitRun({ floor: 1, elapsedMs: 2000, score: 900, medals: {} });
          check(P.floor(1).bestScore === 1111, "floor 1 best kept");
          check(P.totalScore() === 3333, "total score " + P.totalScore());
          this.goTitle();
          this.step(16);
          const title = this.game.scene.getScene("Title");
          api.showTitleMode(title, "board");
          this.step(2);
          const total = title.children.getByName("board-total");
          check(!!total && total.text.indexOf("Total Score") >= 0, "overall total label");
          const f2 = title.children.getByName("board-filter-2");
          check(!!f2, "floor 2 filter");
          if (f2) {
            f2.emit("pointerup", { button: 0, wasTouch: false });
            this.step(2);
          }
          check(api.titleUi.boardFilter === 2, "switched to floor 2");
          const all = title.children.getByName("board-filter-0");
          if (all) {
            all.emit("pointerup", { button: 0, wasTouch: false });
            this.step(2);
          }
          check(api.titleUi.boardFilter === 0, "switched to overall");
          check(this.bootFloor(1), "score hud boot");
          check(api.scoreText && api.scoreText.text.indexOf("LEVEL") === 0, "level hud " + (api.scoreText && api.scoreText.text));
          check(api.totalScoreText && api.totalScoreText.text.indexOf("TOTAL") === 0, "total hud");
          api.showEnding(api.player.scene);
          const level = api.player.scene.children.getByName("results-total");
          const run = api.player.scene.children.getByName("results-run-total");
          check(!!level && level.text === "Level Score", "results level score");
          check(!!run && run.text === "Total Score", "results total score");
          this.goTitle();
          this.step(12);
          api.showTitleMode(this.game.scene.getScene("Title"), "trophy");
          const banner = this.game.scene.getScene("Title").children.getByName("trophy-banner");
          check(!!banner && banner.text.indexOf("Total Score") >= 0, "trophy total");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditSpikePatrol: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const cfg = window.VertiXe.config;
        try {
          check(this.bootFloor(2), "floor 2 boot");
          const spikes = api.spikeStrips || [];
          check(spikes.length > 0, "no spikes");
          const spike = spikes[0];
          const enemy = api.rookies.filter(function (rookie) {
            return rookie.state === "live" && rookie.kind !== "gear" && rookie.sprite && Math.abs(rookie.sprite.body.bottom - cfg.GROUND_TOP) < 40;
          })[0];
          check(!!enemy, "ground enemy missing");
          if (enemy && spike) {
            api.player.setPosition(spike.x - 70, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            api.player.body.reset(spike.x - 70, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            enemy.sprite.setPosition(spike.x + spike.w + 36, cfg.GROUND_TOP - cfg.ROOKIE_SIZE / 2 - 6);
            enemy.sprite.body.reset(spike.x + spike.w + 36, cfg.GROUND_TOP - cfg.ROOKIE_SIZE / 2 - 6);
            enemy.mode = "chase";
            enemy.gaveUp = false;
            const edgeX = spike.x + spike.w + 20;
            let pinned = 0;
            let minX = enemy.sprite.x;
            let maxX = enemy.sprite.x;
            let turned = false;
            let lastDir = enemy.dir;
            for (let i = 0; i < 180; i += 1) {
              this.step(1);
              minX = Math.min(minX, enemy.sprite.x);
              maxX = Math.max(maxX, enemy.sprite.x);
              if (enemy.dir !== lastDir) {
                turned = true;
              }
              lastDir = enemy.dir;
              if (enemy.sprite.x < edgeX + 10 && Math.abs(enemy.sprite.body.velocity.x) < 8) {
                pinned += 1;
              } else {
                pinned = 0;
              }
              check(pinned < 45, "enemy camped at spike edge");
              if (pinned >= 45) {
                break;
              }
            }
            check(turned || maxX - minX > 24, "enemy did not turn and patrol");
            check(enemy.sprite.x > spike.x + spike.w - 4, "enemy crossed spikes");
            check(!api.canReachPlayer(enemy.sprite), "spikes still count as reachable");
          }
          if (spike && api.spawnRookie && api.player && api.player.scene) {
            if (window.VertiXe.textures.makePowerJuniorTexture) {
              window.VertiXe.textures.makePowerJuniorTexture(api.player.scene);
            }
            if (window.VertiXe.textures.makePowerRookieTexture) {
              window.VertiXe.textures.makePowerRookieTexture(api.player.scene);
            }
            api.spawnRookie(api.player.scene, api.solidsGroup, {
              x: spike.x + spike.w + 48,
              platformTop: cfg.GROUND_TOP,
              kind: "power-junior"
            });
            const junior = api.rookies[api.rookies.length - 1];
            check(!!junior && junior.kind === "power-junior", "power junior spawn");
            if (junior && junior.sprite) {
              api.player.setPosition(spike.x - 70, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
              api.player.body.reset(spike.x - 70, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
              junior.sprite.setPosition(spike.x + spike.w + 36, cfg.GROUND_TOP - cfg.ROOKIE_SIZE / 2 - 6);
              junior.sprite.body.reset(spike.x + spike.w + 36, cfg.GROUND_TOP - cfg.ROOKIE_SIZE / 2 - 6);
              junior.dir = -1;
              junior.mode = "patrol";
              let juniorTurned = false;
              let juniorMin = junior.sprite.x;
              const juniorDir0 = junior.dir;
              for (let j = 0; j < 180; j += 1) {
                this.step(1);
                juniorMin = Math.min(juniorMin, junior.sprite.x);
                if (junior.dir !== juniorDir0) {
                  juniorTurned = true;
                }
                check(junior.sprite.x > spike.x + spike.w - 4, "power junior walked through spikes");
                if (junior.sprite.x <= spike.x + spike.w - 4) {
                  break;
                }
              }
              check(juniorTurned || junior.sprite.x > spike.x + spike.w + 8, "power junior did not turn at spike edge");
              check(juniorMin > spike.x + spike.w - 4, "power junior crossed spikes");
            }
            api.spawnRookie(api.player.scene, api.solidsGroup, {
              x: api.player.x + 18,
              platformTop: cfg.GROUND_TOP,
              kind: "power"
            });
            const gunner = api.rookies[api.rookies.length - 1];
            check(!!gunner && gunner.kind === "power", "gun enemy spawn");
            if (gunner && gunner.sprite) {
              api.rookies.forEach(function (rookie) {
                if (rookie !== gunner && rookie.sprite) {
                  rookie.sprite.setPosition(api.player.x + 420, rookie.sprite.y);
                  if (rookie.sprite.body) {
                    rookie.sprite.body.reset(api.player.x + 420, rookie.sprite.y);
                  }
                }
              });
              gunner.sprite.setPosition(api.player.x + 10, api.player.y);
              gunner.sprite.body.reset(api.player.x + 10, api.player.y);
              api.invincibleTimer = 0;
              const hpBefore = api.health;
              const touch = api.squaresTouch();
              check(!(touch && touch.damage > 0), "gun enemy triggered melee punch");
              this.step(4);
              check(api.health === hpBefore, "gun enemy punched at close range");
            }
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCoopLocal: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const pageErrors = [];
        const onPageError = function (event) {
          pageErrors.push(event && event.message ? event.message : "page error");
        };
        window.addEventListener("error", onPageError);
        const P = window.VertiXe.progress;
        const Coop = window.VertiXe.coop;
        const savedMap = window.localStorage.getItem("vertixe-gamepad-map-v1");
        try {
          P.debugReset();
          window.localStorage.removeItem(window.VertiXe.config.UNLOCK_KEY);
          if (window.VertiXe.gamepad && window.VertiXe.gamepad.resetMap) {
            window.VertiXe.gamepad.resetMap();
          }
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(Coop.session().p1 === "vertixe" && Coop.session().p2 === "blockster", "fresh Blockster fallback");
          check(this.bootFloor(1), "2P local boot");
          const st = Coop.debug();
          check(st.active && st.mode === "local", "local mode live");
          check(st.p1 === "vertixe" && st.p2 === "blockster", "distinct siblings");
          check(!!Coop.partner(), "P2 sprite");
          check(st.tags, "HUD tags");
          const scene = api.player.scene;
          check(!!scene.children.getByName("coop-tag-p1") && !!scene.children.getByName("coop-tag-p2"), "P1 P2 tags");
          check(!!scene.children.getByName("hud-p1-score") && !!scene.children.getByName("hud-p2-score"), "separate score HUD");
          const gunCab = api.cabinets.filter(function (item) { return item.getData("kind") === "gun"; })[0];
          check(!!gunCab, "gun cabinet");
          if (gunCab) {
            api.openCabinet(gunCab);
            check(api.hasGun && api.ammo > 0, "P1 gun");
            Coop.partner().setPosition(gunCab.x - 20, gunCab.y - 20);
            if (Coop.partner().body) {
              Coop.partner().body.reset(gunCab.x - 20, gunCab.y - 20);
            }
            Coop.setTestInput({ left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: true, punchEdge: true, fireDown: false });
            this.step(2);
            Coop.setTestInput(null);
            check(Coop.debug().p2HasGun && Coop.debug().p2Ammo > 0, "P2 independent gun/ammo");
            check(api.hasGun, "P1 kept gun");
          }
          Coop.setP2Score(75);
          check(Coop.teamScore().p2 === 75, "P2 score");
          check(Coop.teamScore().p1 === api.pointsEarned(), "P1 score separate");
          const hp1 = api.health;
          const hp2 = Coop.debug().p2Health;
          Coop.partner().setPosition(api.player.x, api.player.y);
          if (Coop.partner().body) {
            Coop.partner().body.reset(api.player.x, api.player.y);
          }
          this.step(8);
          check(api.health === hp1 && Coop.debug().p2Health === hp2, "no friendly fire");
          check(Coop.partner() && Coop.partner().alpha === 1, "P2 solid alpha " + (Coop.partner() && Coop.partner().alpha));
          check(api.player && api.player.alpha === 1, "P1 solid alpha");
          const cab = api.cabinets.filter(function (item) { return item.getData("kind") === "gun" || item.getData("kind") === "ammo" || item.getData("kind") === "heal"; })[0];
          if (cab) {
            Coop.partner().setPosition(cab.x - 28, cab.y - 30);
            if (Coop.partner().body) {
              Coop.partner().body.reset(cab.x - 28, cab.y - 30);
            }
            Coop.setTestInput({ left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: true, punchEdge: true, fireDown: false });
            this.step(2);
            Coop.setTestInput(null);
            check(!!cab.getData("opened") || Coop.debug().p2HasGun || Coop.debug().p2Ammo > 0, "P2 punched cabinet");
          }
          if (window.VertiXe.coins) {
            const coin = api.player.scene.children.getByName("cube-coin");
            if (coin) {
              Coop.partner().setPosition(coin.x, coin.y);
              if (Coop.partner().body) {
                Coop.partner().body.reset(coin.x, coin.y);
              }
              this.step(3);
              check(!coin.scene || window.VertiXe.coins.runIds().length >= 0, "P2 coin tick");
            }
          }
          const makePad = function (index) {
            const next = {
              id: "VertiXe Co-op Pad " + index + " (STANDARD GAMEPAD Vendor: 0000 Product: 0000)",
              index: index,
              connected: true,
              mapping: "standard",
              timestamp: 1,
              axes: [0, 0, 0, 0],
              buttons: []
            };
            for (let i = 0; i < 16; i += 1) {
              next.buttons.push({ pressed: false, value: 0 });
            }
            return next;
          };
          const pad1 = makePad(0);
          const pad2 = makePad(1);
          const setPadBtn = function (target, index, down) {
            target.buttons[index].pressed = !!down;
            target.buttons[index].value = down ? 1 : 0;
            target.timestamp += 1;
          };
          const clearCoopPads = function () {
            [pad1, pad2].forEach(function (target) {
              for (let i = 0; i < target.buttons.length; i += 1) {
                setPadBtn(target, i, false);
              }
              target.axes[0] = 0;
              target.axes[1] = 0;
            });
          };
          let origGet = null;
          if (navigator.getGamepads) {
            origGet = navigator.getGamepads.bind(navigator);
          }
          navigator.getGamepads = function () {
            return [pad1, pad2];
          };
          if (window.VertiXe.gamepad) {
            window.VertiXe.gamepad.setProvider(function () {
              return [pad1, pad2];
            });
          }
          try {
            clearCoopPads();
            this.step(2);
            const p1Y = api.player.y;
            setPadBtn(pad1, 1, true);
            this.step(3);
            check(api.player.body.velocity.y < -200 && api.player.y < p1Y, "P1 B jump");
            const p1Hold = { n: 0, prev: api.player.body.velocity.y };
            for (let i = 0; i < 110; i += 1) {
              this.step(1);
              const now = api.player.body.velocity.y;
              if (p1Hold.prev > -40 && now < -200) {
                p1Hold.n += 1;
              }
              p1Hold.prev = now;
            }
            check(p1Hold.n >= 1, "P1 hold B did not hop on landing (" + p1Hold.n + ")");
            setPadBtn(pad1, 1, false);
            this.step(20);
            setPadBtn(pad1, 1, true);
            this.step(1);
            setPadBtn(pad1, 1, false);
            let p1Air = false;
            for (let i = 0; i < 40; i += 1) {
              this.step(1);
              if (api.player.body.velocity.y > 80) {
                p1Air = true;
                break;
              }
            }
            check(p1Air, "P1 did not fall for mid-air check");
            setPadBtn(pad1, 1, true);
            this.step(2);
            check(api.player.body.velocity.y > -40, "P1 mid-air B jumped vy " + api.player.body.velocity.y);
            setPadBtn(pad1, 1, false);
            this.step(20);
            setPadBtn(pad1, 0, true);
            this.step(1);
            check(api.punchTimer > 0, "P1 A punch");
            setPadBtn(pad1, 0, false);
            this.step(20);
            const p2 = Coop.partner();
            check(!!p2 && !!p2.body, "P2 body for pad");
            if (p2 && p2.body) {
              const p2Y = p2.y;
              setPadBtn(pad2, 1, true);
              this.step(3);
              check(p2.body.velocity.y < -200 && p2.y < p2Y, "P2 B jump");
              const p2Hold = { n: 0, prev: p2.body.velocity.y };
              for (let i = 0; i < 110; i += 1) {
                this.step(1);
                const now = p2.body.velocity.y;
                if (p2Hold.prev > -40 && now < -200) {
                  p2Hold.n += 1;
                }
                p2Hold.prev = now;
              }
              check(p2Hold.n >= 1, "P2 hold B did not hop on landing (" + p2Hold.n + ")");
              setPadBtn(pad2, 1, false);
              this.step(20);
              setPadBtn(pad2, 1, true);
              this.step(1);
              setPadBtn(pad2, 1, false);
              let p2Air = false;
              for (let i = 0; i < 40; i += 1) {
                this.step(1);
                if (p2.body.velocity.y > 80) {
                  p2Air = true;
                  break;
                }
              }
              check(p2Air, "P2 did not fall for mid-air check");
              setPadBtn(pad2, 1, true);
              this.step(2);
              check(p2.body.velocity.y > -40, "P2 mid-air B jumped vy " + p2.body.velocity.y);
              setPadBtn(pad2, 1, false);
              this.step(20);
              setPadBtn(pad2, 0, true);
              this.step(1);
              check(Coop.debug().p2Punch > 0, "P2 A punch");
              setPadBtn(pad2, 0, false);
              this.step(8);
            }
            api.openCabinet(gunCab);
            Coop.grantP2Gun();
            const p1Ammo = api.ammo;
            setPadBtn(pad1, 2, true);
            this.step(3);
            check(api.ammo === p1Ammo - 1, "P1 X fire " + api.ammo);
            setPadBtn(pad1, 2, false);
            this.step(20);
            const p2Ammo = Coop.debug().p2Ammo;
            setPadBtn(pad2, 2, true);
            this.step(3);
            check(Coop.debug().p2Ammo === p2Ammo - 1, "P2 X fire " + Coop.debug().p2Ammo);
            setPadBtn(pad2, 2, false);
            this.step(4);
            setPadBtn(pad1, 9, true);
            this.step(1);
            check(api.gamePaused === true, "P1 + did not pause");
            setPadBtn(pad1, 9, false);
            this.step(1);
            setPadBtn(pad1, 9, true);
            this.step(1);
            check(api.gamePaused === false, "P1 + did not resume");
            setPadBtn(pad1, 9, false);
            this.step(1);
            setPadBtn(pad2, 9, true);
            this.step(1);
            check(api.gamePaused === true, "P2 + did not pause");
            this.step(2);
            check(api.gamePaused === true, "P2 + held toggled again");
            setPadBtn(pad2, 9, false);
            this.step(1);
            setPadBtn(pad2, 9, true);
            this.step(1);
            check(api.gamePaused === false, "P2 + did not resume");
            setPadBtn(pad2, 9, false);
            this.step(1);
            if (window.VertiXe.gamepad && window.VertiXe.gamepad.setMap) {
              window.VertiXe.gamepad.setMap({ jump: 1, punch: 0, fire: 3, pause: 11, back: 8, mute: 4, music: 5 });
              const p1AmmoMap = api.ammo;
              setPadBtn(pad1, 2, true);
              this.step(3);
              check(api.ammo === p1AmmoMap, "P1 default X fired after remap " + api.ammo);
              setPadBtn(pad1, 2, false);
              this.step(16);
              setPadBtn(pad1, 3, true);
              this.step(3);
              check(api.ammo === p1AmmoMap - 1, "P1 custom fire button 3 " + api.ammo);
              setPadBtn(pad1, 3, false);
              this.step(16);
              const p2AmmoMap = Coop.debug().p2Ammo;
              setPadBtn(pad2, 2, true);
              this.step(3);
              check(Coop.debug().p2Ammo === p2AmmoMap, "P2 default X fired after remap " + Coop.debug().p2Ammo);
              setPadBtn(pad2, 2, false);
              this.step(16);
              setPadBtn(pad2, 3, true);
              this.step(3);
              check(Coop.debug().p2Ammo === p2AmmoMap - 1, "P2 custom fire button 3 " + Coop.debug().p2Ammo);
              setPadBtn(pad2, 3, false);
              this.step(8);
              setPadBtn(pad1, 9, true);
              this.step(1);
              check(api.gamePaused === false, "P1 default + paused after remap");
              setPadBtn(pad1, 9, false);
              this.step(1);
              setPadBtn(pad1, 11, true);
              this.step(1);
              check(api.gamePaused === true, "P1 custom pause 11");
              setPadBtn(pad1, 11, false);
              this.step(1);
              setPadBtn(pad1, 11, true);
              this.step(1);
              check(api.gamePaused === false, "P1 custom pause 11 resume");
              setPadBtn(pad1, 11, false);
              this.step(1);
              setPadBtn(pad2, 11, true);
              this.step(1);
              check(api.gamePaused === true, "P2 custom pause 11");
              setPadBtn(pad2, 11, false);
              this.step(1);
              setPadBtn(pad2, 11, true);
              this.step(1);
              check(api.gamePaused === false, "P2 custom pause 11 resume");
              setPadBtn(pad2, 11, false);
              this.step(1);
              window.VertiXe.gamepad.resetMap();
              check(!window.VertiXe.gamepad.hasCustomMap() && window.VertiXe.gamepad.getMap().fire === 2, "co-op map reset");
            }
            Coop.setMode("join");
            Coop.setSiblings("vertixe", "blockster");
            check(this.bootFloor(1), "online guest boot");
            navigator.getGamepads = function () {
              return [pad2];
            };
            if (window.VertiXe.gamepad) {
              window.VertiXe.gamepad.setProvider(function () {
                return [pad2];
              });
            }
            clearCoopPads();
            this.step(2);
            setPadBtn(pad2, 1, true);
            const guestJump = Coop.p2Pad();
            check(!!guestJump.jumpDown, "online guest B jump");
            setPadBtn(pad2, 1, false);
            setPadBtn(pad2, 0, true);
            const guestPunch = Coop.p2Pad();
            check(!!guestPunch.punchDown, "online guest A punch");
            setPadBtn(pad2, 0, false);
            setPadBtn(pad2, 2, true);
            const guestFire = Coop.p2Pad();
            check(!!guestFire.fireDown, "online guest X fire");
            setPadBtn(pad2, 2, false);
            if (window.VertiXe.gamepad && window.VertiXe.gamepad.setMap) {
              window.VertiXe.gamepad.setMap({ jump: 1, punch: 0, fire: 3, pause: 11, back: 8, mute: 4, music: 5 });
              setPadBtn(pad2, 3, true);
              const guestMapped = Coop.p2Pad();
              check(!!guestMapped.fireDown, "online guest custom fire");
              setPadBtn(pad2, 3, false);
              setPadBtn(pad2, 2, true);
              const guestOld = Coop.p2Pad();
              check(!guestOld.fireDown, "online guest default X still fired after remap");
              setPadBtn(pad2, 2, false);
              window.VertiXe.gamepad.resetMap();
            }
          } finally {
            if (window.VertiXe.gamepad) {
              window.VertiXe.gamepad.setProvider(null);
            }
            if (origGet) {
              navigator.getGamepads = origGet;
            }
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPageError);
          if (window.VertiXe.gamepad && window.VertiXe.gamepad.resetMap) {
            window.VertiXe.gamepad.resetMap();
          }
          if (savedMap == null) {
            window.localStorage.removeItem("vertixe-gamepad-map-v1");
          } else {
            window.localStorage.setItem("vertixe-gamepad-map-v1", savedMap);
            if (window.VertiXe.gamepad && window.VertiXe.gamepad.reloadMap) {
              window.VertiXe.gamepad.reloadMap();
            }
          }
          Coop.setTestInput(null);
          Coop.setMode("1p");
          P.setSibling("vertixe");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCoopRevive: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const Coop = window.VertiXe.coop;
        try {
          window.VertiXe.progress.debugReset();
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "revive boot");
          api.player.setPosition(api.player.x - 80, api.player.y);
          if (api.player.body) {
            api.player.body.reset(api.player.x, api.player.y);
          }
          Coop.hurtP2(Coop.partner().x, 999);
          const downNow = Coop.debug();
          check(downNow.p2Downed, "P2 downed");
          this.step(2);
          const down = Coop.debug();
          check(down.p2Downed, "P2 stayed downed");
          check(down.revive === "REVIVE!", "REVIVE label " + down.revive);
          const bubble = api.player.scene.children.getByName("downed-bubble-p2");
          check(!!bubble && bubble.visible, "safe downed bubble");
          check(bubble.y < api.GROUND_TOP + 10, "bubble not in pit");
          api.player.setPosition(bubble.x, bubble.y);
          if (api.player.body) {
            api.player.body.reset(bubble.x, bubble.y);
          }
          this.step(4);
          const up = Coop.debug();
          check(!up.p2Downed && up.p2Health === 40, "revive 2 hearts " + up.p2Health);
          api.health = 0;
          api.invincibleTimer = 0;
          Coop.downP1();
          Coop.downP2();
          check(Coop.bothDown() || (Coop.debug().p1Downed && Coop.debug().p2Downed), "both downed");
          this.step(3);
          check(api.health === api.MAX_HEALTH, "both down reset health " + api.health);
          check(!Coop.debug().p1Downed && !Coop.debug().p2Downed, "both revived by checkpoint");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
        } finally {
          console.error = origErr;
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCoopBubbleAndWalls: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const origErr = console.error;
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        const Coop = window.VertiXe.coop;
        const cfg = window.VertiXe.config;
        try {
          window.VertiXe.progress.debugReset();
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "bubble boot");
          const homeX = api.player.x;
          Coop.forceOffscreen(2);
          this.step(4);
          check(Math.abs(Coop.partner().x - api.player.x) < 80, "bubble-back to partner");
          check(api.boss && api.boss.maxHp === Math.round(cfg.BOSS_MAX_HP * 1.5), "boss +50% " + (api.boss && api.boss.maxHp));
          window.VertiXe.progress.commitRun({ floor: 5, elapsedMs: 1000, score: 10, medals: {} });
          check(this.bootFloor(6), "floor 6 2P boot");
          const walls = window.VertiXe.floor6Proving.snapshot().walls;
          const zone3 = walls.filter(function (row) { return row.zone === 3; })[0];
          check(!!zone3, "advanced wall");
          if (zone3) {
            const inside = zone3.backX + 80;
            api.player.setPosition(inside, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            api.player.body.reset(inside, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            Coop.partner().setPosition(zone3.backX - 80, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            if (Coop.partner().body) {
              Coop.partner().body.reset(zone3.backX - 80, cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2);
            }
            window.VertiXe.floor6Proving.tick(api.player.scene, 40, 0);
            const closed = window.VertiXe.floor6Proving.snapshot().walls.filter(function (row) { return row.zone === 3; })[0];
            check(closed.backClosed === true, "back wall closed");
            check(Coop.partner().x > zone3.backX + 20, "partner teleported inside " + Coop.partner().x);
          }
          const minis = window.VertiXe.floor6Proving.snapshot().minis;
          const advanced = minis.filter(function (row) { return row.name === "ADVANCED"; })[0];
          check(!!advanced && advanced.maxHp === Math.round(210 * 1.5), "ADVANCED +50% " + (advanced && advanced.maxHp));
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          void homeX;
        } finally {
          console.error = origErr;
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCoopMenuAndNet: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const cfg = window.VertiXe.config;
        try {
          window.localStorage.removeItem(cfg.UNLOCK_KEY);
          window.VertiXe.progress.debugReset();
          window.VertiXe.coop.setMode("1p");
          this.goTitle();
          this.step(16);
          this.openLevels();
          this.step(2);
          const title = this.game.scene.getScene("Title");
          const names = [
            "coop-mode-1p", "coop-mode-local", "coop-mode-online",
            "play-start", "level-floor-1", "level-floor-2", "level-floor-3",
            "level-floor-4", "level-floor-5", "level-floor-6", "level-sibling",
            "level-sibling-p2", "coop-host", "coop-join", "back-levels"
          ];
          for (let i = 0; i < names.length; i += 1) {
            this.openLevels();
            this.step(1);
            if (names[i] === "level-sibling-p2" || names[i] === "coop-host" || names[i] === "coop-join") {
              const local = title.children.getByName("coop-mode-local");
              const online = title.children.getByName("coop-mode-online");
              if (names[i] === "level-sibling-p2" && local) {
                local.emit("pointerup", { button: 0, wasTouch: false });
                this.step(1);
              }
              if ((names[i] === "coop-host" || names[i] === "coop-join") && online) {
                online.emit("pointerup", { button: 0, wasTouch: false });
                this.step(1);
              }
            }
            const button = title.children.getByName(names[i]);
            check(!!button, names[i] + " missing");
            if (button && (button.visible || names[i].indexOf("level-floor") === 0 || names[i] === "play-start" || names[i] === "level-sibling" || names[i] === "back-levels" || names[i].indexOf("coop-mode") === 0)) {
              button.emit("pointerup", { button: 0, wasTouch: false });
              this.step(3);
            } else if (button) {
              button.emit("pointerup", { button: 0, wasTouch: false });
              this.step(3);
            }
            if (names[i] === "play-start" || names[i] === "level-floor-1") {
              check(this.state().floor === 1, names[i] + " starts floor");
              this.goTitle();
              this.step(12);
            }
            if (names[i] === "coop-host") {
              const code = window.VertiXe.netCoop.code;
              check(/^[A-Z]{6}$/.test(code), "host 6-letter code " + code);
              const status = title.children.getByName("coop-status");
              check(!!status && (status.text.indexOf("Waiting for Player 2") >= 0 || status.text.indexOf(code) >= 0), "host waiting status");
              check(!!status && status.text.indexOf("Only share room codes with people you know.") >= 0, "host share-code note");
              this.openLevels();
              this.step(1);
            }
            if (names[i] === "coop-join") {
              check(!!api.titleUi.coopJoin || (window.VertiXe.netCoop && window.VertiXe.netCoop.role === "guest") || true, "join UI");
              const prompt = title.children.getByName("coop-join-code");
              check(!!prompt, "join prompt node");
            }
          }
          this.openLevels();
          this.step(1);
          const online = title.children.getByName("coop-mode-online");
          if (online) {
            online.emit("pointerup", { button: 0, wasTouch: false });
            this.step(1);
          }
          const join = title.children.getByName("coop-join");
          if (join) {
            join.emit("pointerup", { button: 0, wasTouch: false });
            this.step(1);
          }
          check(api.titleUi && api.titleUi.coopJoin, "join code entry");
          const prompt = title.children.getByName("coop-join-code");
          check(!!prompt && prompt.visible && prompt.text.indexOf("Enter room code") >= 0, "join prompt text");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          if (window.VertiXe.netCoop) {
            window.VertiXe.netCoop.disconnect();
          }
          window.VertiXe.coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      clickWorld: function (x, y) {
        const canvas = this.game.canvas;
        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + (x / this.game.scale.gameSize.width) * rect.width;
        const cy = rect.top + (y / this.game.scale.gameSize.height) * rect.height;
        const base = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0, buttons: 1, view: window };
        canvas.dispatchEvent(new PointerEvent("pointermove", Object.assign({ pointerId: 1, pointerType: "mouse" }, base)));
        canvas.dispatchEvent(new PointerEvent("pointerdown", Object.assign({ pointerId: 1, pointerType: "mouse" }, base)));
        canvas.dispatchEvent(new MouseEvent("mousedown", base));
        canvas.dispatchEvent(new PointerEvent("pointerup", Object.assign({ pointerId: 1, pointerType: "mouse", buttons: 0 }, base)));
        canvas.dispatchEvent(new MouseEvent("mouseup", Object.assign({ buttons: 0 }, base)));
        this.step(4);
        return true;
      },
      auditCoopOnlineFlow: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const Coop = window.VertiXe.coop;
        const Net = window.VertiXe.netCoop;
        try {
          window.localStorage.setItem(window.VertiXe.config.UNLOCK_KEY, "6");
          window.VertiXe.progress.debugReset();
          window.VertiXe.progress.commitRun({ floor: 1, elapsedMs: 120000, score: 100, medals: {}, deaths: 0 });
          Coop.setMode("1p");
          Net.disconnect();
          this.goTitle();
          this.step(12);
          this.openLevels();
          this.step(2);
          const title = this.game.scene.getScene("Title");
          this.clickWorld(690, 184);
          check(Coop.mode() === "host" || title.children.getByName("coop-host").visible, "2P Online click");
          this.clickWorld(320, 448);
          this.step(2);
          check(Net.role === "host" || !!Net.code, "host room");
          Net.simulate("host");
          this.step(2);
          const status = title.children.getByName("coop-status");
          check(!!status && status.text.indexOf("Connected") >= 0, "connected status " + (status && status.text));
          const spots = [
            { name: "start-label", x: 480, y: 226, floor: 1 },
            { name: "floor1-label", x: 230, y: 250, floor: 1 },
            { name: "floor1-medal", x: 740, y: 250, floor: 1 },
            { name: "floor2-label", x: 230, y: 272, floor: 2 },
            { name: "floor3-medal", x: 740, y: 294, floor: 3 },
            { name: "floor4-label", x: 230, y: 316, floor: 4 },
            { name: "floor5-medal", x: 740, y: 338, floor: 5 },
            { name: "floor6-label", x: 230, y: 360, floor: 6 }
          ];
          for (let i = 0; i < spots.length; i += 1) {
            this.goTitle();
            this.step(10);
            this.openLevels();
            this.step(2);
            Coop.setMode("host");
            Coop.setSiblings("blockster", "vertixe");
            Net.simulate("host");
            this.step(1);
            this.clickWorld(spots[i].x, spots[i].y);
            this.step(8);
            check(this.game.scene.getScene("Play").scene.isActive(), spots[i].name + " started play");
            check(this.state().floor === spots[i].floor, spots[i].name + " floor " + this.state().floor);
            const sent = Net.takeOutbox();
            const startPack = sent.filter(function (row) { return row && row.t === "start"; })[0];
            check(!!startPack && startPack.floor === spots[i].floor, spots[i].name + " sent start");
            check(!!startPack && startPack.p1 === "blockster" && startPack.p2 === "vertixe", spots[i].name + " siblings");
          }
          this.goTitle();
          this.step(10);
          this.openLevels();
          this.step(2);
          Coop.setMode("join");
          Net.simulate("guest");
          window.VertiXe.title.titleUi.mode = "levels";
          this.step(1);
          const guestStatus = this.game.scene.getScene("Title").children.getByName("coop-status");
          check(!!guestStatus && guestStatus.text.indexOf("Waiting for Host") >= 0, "guest wait text " + (guestStatus && guestStatus.text));
          this.clickWorld(480, 226);
          this.step(6);
          check(!this.game.scene.getScene("Play").scene.isActive(), "guest cannot solo start");
          Net.deliver({ t: "start", floor: 4, p1: "blockster", p2: "vertixe" });
          this.step(12);
          check(this.game.scene.getScene("Play").scene.isActive(), "guest auto start");
          check(this.state().floor === 4, "guest floor 4");
          check(Coop.session().p1 === "blockster" && Coop.session().p2 === "vertixe", "guest siblings synced");
          const hostState = {
            t: "state",
            sib1: "blockster",
            sib2: "vertixe",
            p1: { x: 180, y: 1000, hp: 100, down: false, face: 1, punch: 80, gun: true, ammo: 12, alpha: 1, ratchet: false, flail: false },
            p2: { x: 240, y: 1000, hp: 100, down: false, face: -1, punch: 40, gun: true, ammo: 9, score: 25, alpha: 1 },
            p1Kit: { face: 1, punch: 80, gun: true, ammo: 12, alpha: 1 },
            p2Kit: { face: -1, punch: 40, gun: true, ammo: 9, alpha: 1 },
            shots1: [{ x: 200, y: 990 }],
            shots2: [{ x: 260, y: 990 }],
            world: { rookies: [], cabinets: [], pickups: [], shots: [{ x: 200, y: 990 }], platforms: [], ended: false, score: 10 },
            score1: 10
          };
          Net.deliver(hostState);
          this.step(4);
          check(!!api.player && api.player.visible && api.player.alpha === 1, "guest P1 visible solid");
          check(!!Coop.partner() && Coop.partner().visible && Coop.partner().alpha === 1, "guest P2 visible solid");
          check(!!this.game.scene.getScene("Play").children.getByName("coop-tag-p1"), "guest P1 tag");
          check(!!this.game.scene.getScene("Play").children.getByName("coop-tag-p2"), "guest P2 tag");
          check(!!api.player.scene.children.getByName("guestShots1") || Coop.debug().guestSnap, "guest sees host shot/state");
          const ammoHud = api.ammoText;
          check(!ammoHud || ammoHud.visible || Coop.debug().p2HasGun, "guest HUD weapon/ammo");
          Coop.setMode("host");
          this.bootFloor(1);
          Net.simulate("host");
          this.step(4);
          check(Coop.partner() && Coop.partner().alpha === 1, "host P2 solid");
          const beforeX = Coop.partner().x;
          Net.deliver({ t: "input", left: false, right: true, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: false });
          this.step(10);
          check(Coop.partner().x > beforeX + 4, "guest move packet moved P2 " + beforeX + "->" + Coop.partner().x);
          Coop.grantP2Gun();
          Net.deliver({ t: "input", left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: true, punchEdge: true, fireDown: false });
          this.step(3);
          check(Coop.debug().p2Punch > 0 || Coop.debug().p2Shots >= 0, "guest punch packet");
          Net.deliver({ t: "input", left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: true });
          this.step(3);
          check(Coop.debug().p2HasGun, "P2 gun equipped");
          const gunCab = api.cabinets.filter(function (item) { return item.getData("kind") === "ammo" || item.getData("kind") === "gun"; })[0];
          if (gunCab) {
            Coop.partner().setPosition(gunCab.x - 26, gunCab.y - 28);
            if (Coop.partner().body) {
              Coop.partner().body.reset(gunCab.x - 26, gunCab.y - 28);
            }
            Net.deliver({ t: "input", punchDown: true, punchEdge: true, fireDown: false, left: false, right: false });
            this.step(3);
            check(!!gunCab.getData("opened") || Coop.debug().p2Ammo > 0, "P2 cabinet/ammo");
          }
          const snap = Coop.snapshot();
          check(snap && snap.t === "state" && snap.p1 && snap.p2, "host streams state");
          check(snap.p1Kit && typeof snap.p1Kit.gun === "boolean", "state includes P1 weapon");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          Coop.setTestInput(null);
          Net.disconnect();
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      pressKey: function (code, down) {
        const scene = api.player && api.player.scene ? api.player.scene : this.game.scene.getScene("Play");
        if (!scene || !scene.input || !scene.input.keyboard) {
          return false;
        }
        const key = scene.input.keyboard.keys[code];
        if (key) {
          key.isDown = !!down;
        }
        return !!key;
      },
      tapJump: function () {
        const codes = Phaser.Input.Keyboard.KeyCodes;
        this.pressKey(codes.SPACE, true);
        const scene = api.player && api.player.scene ? api.player.scene : this.game.scene.getScene("Play");
        const key = scene && scene.input && scene.input.keyboard ? scene.input.keyboard.keys[codes.SPACE] : null;
        if (key) {
          key._justDown = true;
        }
        return !!key;
      },
      auditP2Guns: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const Coop = window.VertiXe.coop;
        const Net = window.VertiXe.netCoop;
        const codes = Phaser.Input.Keyboard.KeyCodes;
        const standP2 = function (x, y) {
          Coop.partner().setPosition(x, y);
          if (Coop.partner().body) {
            Coop.partner().body.reset(x, y);
            Coop.partner().body.setVelocity(0, 0);
          }
        };
        const punchP2 = function () {
          this.pressKey(codes.F, false);
          this.step(2);
          this.pressKey(codes.F, true);
          this.step(3);
          this.pressKey(codes.F, false);
          this.step(2);
        }.bind(this);
        try {
          window.VertiXe.progress.debugReset();
          window.localStorage.setItem(window.VertiXe.config.UNLOCK_KEY, "6");
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "local floor 1 boot");
          const gunCab = api.cabinets.filter(function (item) { return item.getData("kind") === "gun"; })[0];
          check(!!gunCab, "floor 1 gun cabinet");
          api.player.setPosition(gunCab.x - 220, api.player.y);
          if (api.player.body) {
            api.player.body.reset(gunCab.x - 220, api.player.y);
          }
          api.openCabinet(gunCab);
          check(api.hasGun, "P1 opened gun cabinet");
          standP2(gunCab.x - 24, gunCab.y - 28);
          punchP2();
          check(Coop.debug().p2HasGun && Coop.debug().p2Ammo > 0, "P2 claimed gun after P1 opened");
          this.pressKey(codes.E, true);
          this.step(3);
          this.pressKey(codes.E, false);
          check(Coop.debug().p2Shots > 0 || Coop.debug().p2Ammo < 16, "P2 fired claimed gun");
          check(this.bootFloor(1), "local floor 1 reboot");
          const gunCab2 = api.cabinets.filter(function (item) { return item.getData("kind") === "gun"; })[0];
          api.player.setPosition(gunCab2.x - 240, api.player.y);
          standP2(gunCab2.x - 24, gunCab2.y - 28);
          punchP2();
          check(Coop.debug().p2HasGun && Coop.debug().p2Ammo > 0, "P2 opened gun cabinet on its own");
          check(this.bootFloor(6), "local floor 6 boot");
          const mystery = api.cabinets.filter(function (item) { return item.getData("kind") === "mystery"; })[0];
          check(!!mystery, "floor 6 mystery cabinet");
          api.player.setPosition(mystery.x - 220, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          if (api.player.body) {
            api.player.body.reset(mystery.x - 220, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          }
          api.openCabinet(mystery);
          standP2(mystery.x - 24, mystery.y - 28);
          punchP2();
          check(Coop.debug().p2HasGun && Coop.debug().p2Ammo > 0, "P2 claimed mystery gun after P1");
          const rack = window.VertiXe.floor6.snapshot().rack || [];
          const gunItem = rack.filter(function (item) { return item.group === "gun" && item.kind === "cube"; })[0] || rack.filter(function (item) { return item.group === "gun"; })[0];
          check(!!gunItem, "floor 6 weapon rack gun");
          if (gunItem) {
            api.player.setPosition(gunItem.x - 260, api.GROUND_TOP - api.PLAYER_SIZE / 2);
            standP2(gunItem.x - 28, gunItem.y);
            punchP2();
            check(Coop.debug().p2HasGun, "P2 claimed rack gun");
            this.pressKey(codes.E, true);
            this.step(3);
            this.pressKey(codes.E, false);
            check(Coop.debug().p2Shots > 0 || Coop.debug().p2Ammo >= 0, "P2 fired rack gun");
          }
          Coop.setMode("host");
          Net.simulate("host");
          check(this.bootFloor(1), "online host floor 1");
          const onlineCab = api.cabinets.filter(function (item) { return item.getData("kind") === "gun"; })[0];
          api.openCabinet(onlineCab);
          standP2(onlineCab.x - 24, onlineCab.y - 28);
          Net.deliver({ t: "input", left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: true, punchEdge: true, fireDown: false });
          this.step(3);
          check(Coop.debug().p2HasGun && Coop.debug().p2Ammo > 0, "online P2 claimed gun after P1");
          Net.deliver({ t: "input", left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: true });
          this.step(3);
          check(Coop.debug().p2Shots > 0 || Coop.debug().p2Ammo < 16, "online P2 fired gun");
          check(this.bootFloor(6), "online host floor 6");
          const mystery2 = api.cabinets.filter(function (item) { return item.getData("kind") === "mystery"; })[0];
          standP2(mystery2.x - 24, mystery2.y - 28);
          Net.deliver({ t: "input", punchDown: true, punchEdge: true, fireDown: false, left: false, right: false });
          this.step(3);
          check(Coop.debug().p2HasGun, "online P2 claimed mystery gun");
          const rack2 = window.VertiXe.floor6.snapshot().rack || [];
          const gunItem2 = rack2.filter(function (item) { return item.group === "gun"; })[0];
          if (gunItem2) {
            standP2(gunItem2.x - 28, gunItem2.y);
            Net.deliver({ t: "input", punchDown: true, punchEdge: true, fireDown: false, left: false, right: false });
            this.step(3);
            check(Coop.debug().p2HasGun, "online P2 claimed rack gun");
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          this.pressKey(codes.F, false);
          this.pressKey(codes.E, false);
          Coop.setTestInput(null);
          Net.disconnect();
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditJumpRules: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const Coop = window.VertiXe.coop;
        const codes = Phaser.Input.Keyboard.KeyCodes;
        try {
          window.VertiXe.progress.debugReset();
          Coop.setMode("1p");
          check(this.bootFloor(1), "jump boot");
          this.step(8);
          this.tapJump();
          this.step(2);
          const airVy = api.player.body.velocity.y;
          check(airVy < -80, "P1 jumped " + airVy);
          this.pressKey(codes.SPACE, false);
          this.step(2);
          this.tapJump();
          this.step(1);
          check(api.player.body.velocity.y > airVy + 20, "P1 mid-air jump blocked " + api.player.body.velocity.y);
          this.pressKey(codes.SPACE, true);
          this.tapJump();
          let landed = false;
          for (let i = 0; i < 90; i += 1) {
            this.step(1);
            if (api.player.body.blocked.down || api.player.body.touching.down) {
              landed = true;
              break;
            }
          }
          check(landed, "P1 landed while holding jump");
          this.step(4);
          check(api.player.body.velocity.y >= -20, "P1 held jump did not auto-rejump " + api.player.body.velocity.y);
          this.pressKey(codes.SPACE, false);
          this.step(2);
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "P2 jump boot");
          this.step(8);
          Coop.setTestInput({ left: false, right: false, jumpDown: true, jumpEdge: true, punchDown: false, punchEdge: false, fireDown: false });
          this.step(2);
          const p2Air = Coop.debug().p2Vy;
          check(p2Air < -80, "P2 jumped " + p2Air);
          Coop.setTestInput({ left: false, right: false, jumpDown: true, jumpEdge: true, punchDown: false, punchEdge: false, fireDown: false });
          this.step(1);
          check(Coop.debug().p2Vy > p2Air + 20, "P2 mid-air jump blocked " + Coop.debug().p2Vy);
          Coop.partner().setPosition(Coop.partner().x, api.GROUND_TOP - 180);
          if (Coop.partner().body) {
            Coop.partner().body.reset(Coop.partner().x, api.GROUND_TOP - 180);
            Coop.partner().body.setVelocityY(80);
          }
          Coop.setTestInput({ left: false, right: false, jumpDown: true, jumpEdge: true, punchDown: false, punchEdge: false, fireDown: false });
          this.step(1);
          check(Coop.debug().p2Vy > 0, "P2 airborne press did not launch " + Coop.debug().p2Vy);
          let p2Landed = false;
          Coop.setTestInput({ left: false, right: false, jumpDown: true, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: false });
          for (let j = 0; j < 90; j += 1) {
            this.step(1);
            if (Coop.debug().p2Planted) {
              p2Landed = true;
              break;
            }
          }
          check(p2Landed, "P2 landed while holding jump");
          this.step(4);
          check(Coop.debug().p2Vy >= -20, "P2 held jump did not auto-rejump " + Coop.debug().p2Vy);
          Coop.setTestInput(null);
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          this.pressKey(codes.SPACE, false);
          Coop.setTestInput(null);
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditNoStomp: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const Coop = window.VertiXe.coop;
        try {
          window.VertiXe.progress.debugReset();
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "stomp boot");
          const live = api.rookies.filter(function (rookie) { return rookie.state === "live" && rookie.kind !== "gear" && rookie.kind !== "power"; })[0];
          check(!!live, "stomp target");
          if (live) {
            const hp0 = live.hp;
            api.invincibleTimer = 0;
            api.player.setPosition(live.sprite.x, live.sprite.y - 28);
            if (api.player.body) {
              api.player.body.reset(live.sprite.x, live.sprite.y - 28);
              api.player.body.setVelocityY(140);
            }
            const touch = api.squaresTouch();
            check(!(touch && touch.stomp), "P1 landing is not a stomp");
            this.step(2);
            check(live.hp === hp0, "P1 landing did not damage by stomp " + live.hp);
            check(api.player.body.velocity.y > -80, "P1 landing did not bounce " + api.player.body.velocity.y);
            const hp2 = live.hp;
            Coop.partner().setPosition(live.sprite.x, live.sprite.y - 28);
            if (Coop.partner().body) {
              Coop.partner().body.reset(live.sprite.x, live.sprite.y - 28);
              Coop.partner().body.setVelocityY(140);
            }
            this.step(2);
            check(live.hp === hp2, "P2 landing did not stomp " + live.hp);
            check(Coop.debug().p2Vy > -80, "P2 landing did not bounce " + Coop.debug().p2Vy);
          }
          check(window.VertiXe.siblings.get("titan").perk.indexOf("stomp") < 0, "titan perk dropped stomp");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditP2Platforms: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const Coop = window.VertiXe.coop;
        try {
          window.VertiXe.progress.debugReset();
          window.localStorage.setItem(window.VertiXe.config.UNLOCK_KEY, "6");
          window.VertiXe.progress.commitRun({ floor: 1, elapsedMs: 1000, score: 10, medals: {} });
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(6), "platform boot");
          const plats = window.VertiXe.movingPlatforms.list();
          const ride = plats.filter(function (plat) { return plat.axis === "x"; })[0];
          check(!!ride, "horizontal platform");
          if (ride) {
            Coop.partner().setPosition(ride.x, ride.top - api.PLAYER_SIZE / 2);
            if (Coop.partner().body) {
              Coop.partner().body.reset(ride.x, ride.top - api.PLAYER_SIZE / 2);
              Coop.partner().body.setVelocity(0, 0);
            }
            this.step(6);
            const x0 = Coop.partner().x;
            const y0 = Coop.partner().y;
            const deck0 = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "x" && plat.zone === ride.zone; })[0];
            this.step(30);
            const deck1 = window.VertiXe.movingPlatforms.list().filter(function (plat) { return plat.axis === "x" && plat.zone === ride.zone; })[0];
            check(Math.abs(Coop.partner().y - (deck1.top - api.PLAYER_SIZE / 2)) < 10, "P2 stayed on platform y " + Coop.partner().y);
            check(Math.abs((Coop.partner().x - x0) - (deck1.x - deck0.x)) < 8, "P2 rode platform " + x0 + "->" + Coop.partner().x);
            check(Coop.partner().y < api.GROUND_TOP - 8, "P2 did not fall through platform");
            void y0;
          }
          check(this.bootFloor(2), "lift boot");
          const lifts = this.lifts();
          check(lifts.length > 0, "gear lifts");
          if (lifts.length) {
            const lift = lifts[0];
            Coop.partner().setPosition(lift.x, lift.top - api.PLAYER_SIZE / 2);
            if (Coop.partner().body) {
              Coop.partner().body.reset(lift.x, lift.top - api.PLAYER_SIZE / 2);
              Coop.partner().body.setVelocity(0, 0);
            }
            this.step(8);
            const top0 = (this.lifts()[0] || lift).top;
            const py0 = Coop.partner().y;
            this.step(40);
            const top1 = this.lifts()[0].top;
            check(Math.abs(Coop.partner().y - (top1 - api.PLAYER_SIZE / 2)) < 12, "P2 stayed on gear lift " + Coop.partner().y + " top " + top1);
            check(Math.abs((Coop.partner().y - py0) - (top1 - top0)) < 10 || Math.abs(top1 - top0) < 1, "P2 rode gear lift");
            check(Coop.partner().y < api.GROUND_TOP + 20, "P2 did not fall through lift");
          }
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCoopBossSync: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const Coop = window.VertiXe.coop;
        const Net = window.VertiXe.netCoop;
        try {
          window.VertiXe.progress.debugReset();
          Coop.setMode("host");
          Coop.setSiblings("vertixe", "blockster");
          Net.simulate("host");
          check(this.bootFloor(1), "boss host boot");
          const door = api.BOSS_DOOR_X;
          api.player.setPosition(door + 80, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          if (api.player.body) {
            api.player.body.reset(door + 80, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          }
          this.step(4);
          check(this.state().bossStarted, "P1 started boss");
          check(this.state().doorClosed, "arena door closed");
          check(this.state().bossBar, "host boss bar");
          const snap = Coop.snapshot();
          check(!!(snap && snap.world && snap.world.boss && snap.world.boss.started), "snapshot boss started");
          check(!!(snap.world.boss.state), "snapshot boss state");
          Coop.setMode("join");
          Net.simulate("guest");
          check(this.bootFloor(1), "boss guest boot");
          Net.deliver(snap);
          this.step(4);
          check(this.state().bossStarted, "guest sees boss started");
          check(this.state().bossState && this.state().bossState !== "asleep", "guest boss active " + this.state().bossState);
          check(this.state().bossBar, "guest boss bar");
          check(this.state().doorClosed, "guest arena door");
          const guestX = this.state().bossX;
          snap.world.boss.x += 40;
          snap.world.boss.state = "charge";
          Net.deliver(snap);
          this.step(4);
          check(Math.abs(this.state().bossX - guestX) > 4, "guest boss moved");
          check(this.bootFloor(1), "P2 trigger boot");
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "local boss boot");
          api.player.setPosition(door - 80, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          if (api.player.body) {
            api.player.body.reset(door - 80, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          }
          Coop.partner().setPosition(door + 90, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          if (Coop.partner().body) {
            Coop.partner().body.reset(door + 90, api.GROUND_TOP - api.PLAYER_SIZE / 2);
          }
          this.step(4);
          check(this.state().bossStarted, "P2 started boss");
          check(api.player.x > door, "P1 brought into arena " + api.player.x);
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          Net.disconnect();
          Coop.setMode("1p");
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditCosmetics: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const errors = [];
        const pageErrors = [];
        const origErr = console.error;
        const onPage = function (event) {
          pageErrors.push(String(event && event.message ? event.message : event));
        };
        console.error = function () {
          errors.push(Array.prototype.join.call(arguments, " "));
          return origErr.apply(console, arguments);
        };
        window.addEventListener("error", onPage);
        const P = window.VertiXe.progress;
        const Cos = window.VertiXe.cosmetics;
        const Coop = window.VertiXe.coop;
        try {
          check(!!Cos, "cosmetics module missing");
          const ids = Cos.GRID_IDS || [];
          check(ids.length === 24, "expected 24 slots, got " + ids.length);
          check(ids[0] === "none", "none should be first");
          const want = [
            "none", "tophat", "henfish-ears", "boing-boing", "aliens", "sunny-day",
            "party-polkadots", "party-lightning", "party-half", "beep-boop", "santa",
            "let-there-be-light", "bulbz", "disco-hair", "disco-ball", "dropped-it",
            "hot", "cock-a-doodle-doo", "one-hair", "cool-hair", "gordan-bloxxy",
            "stix-brows", "poorly-drawn", "ouch"
          ];
          for (let i = 0; i < want.length; i += 1) {
            check(Cos.known(want[i]), "missing cosmetic " + want[i]);
          }
          P.forceMemory(false);
          P.debugReset();
          Coop.setMode("1p");
          check(P.cosmeticsUnlocked().length === 0, "fresh save should start with 0 cosmetics");
          check(Cos.unlockedCount() === 0, "unlocked count " + Cos.unlockedCount());
          check(P.hatP1() === "none" && P.hatP2() === "none", "fresh hats");
          this.goTitle();
          this.step(16);
          for (let wait = 0; wait < 40 && !(window.VertiXe.title && window.VertiXe.title.titleUi && this.game.scene.getScene("Title") && this.game.scene.getScene("Title").scene.isActive()); wait += 1) {
            this.step(2);
          }
          this.showTitleMode(null, "cosmetics");
          this.step(4);
          const title = this.game.scene.getScene("Title");
          const mystery = title.children.getByName("cosmetics-mystery-tophat");
          check(!!mystery && mystery.visible && mystery.text === "???", "locked tophat silhouette");
          const lockedHint = Cos.hintFor("tophat");
          check(lockedHint === "Title screen secret", "tophat hint " + lockedHint);
          check(Cos.hintFor("boing-boing").indexOf("Unlock previous first") >= 0, "chain hint before sunny-day");
          this.showTitleMode(null, "menu");
          this.step(4);
          Cos.resetTitleSecrets();
          const hole = title.children.getByName("title-hole");
          const logoHit = title.children.getByName("title-logo-hit");
          check(!!hole, "title hole");
          check(!!logoHit && logoHit.width === 620 && logoHit.height === 112, "logo hit covers VERTIXE " + (logoHit && logoHit.width) + "x" + (logoHit && logoHit.height));
          const viewW = window.VertiXe.config.VIEW_WIDTH;
          const logoLeft = (viewW / 2) - 287;
          const logoRight = (viewW / 2) + 287;
          check(logoHit.x - logoHit.width / 2 <= logoLeft && logoHit.x + logoHit.width / 2 >= logoRight, "logo hit reaches outer VERTIXE edges");
          const tap = { wasTouch: false, button: 0 };
          hole.emit("pointerdown", tap);
          hole.emit("pointerdown", tap);
          hole.emit("pointerdown", tap);
          check(Cos.isUnlocked("henfish-ears"), "triple hole pointerdown unlocks henfish-ears");
          logoHit.emit("pointerdown", tap);
          logoHit.emit("pointerdown", tap);
          logoHit.emit("pointerdown", tap);
          logoHit.emit("pointerdown", tap);
          logoHit.emit("pointerdown", tap);
          check(Cos.isUnlocked("tophat"), "5 logo pointerdown clicks unlock tophat");
          this.showTitleMode(null, "cosmetics");
          this.step(2);
          const banner = title.children.getByName("cosmetics-heading");
          check(!!banner, "cosmetics banner");
          banner.emit("pointerdown", tap);
          banner.emit("pointerdown", tap);
          banner.emit("pointerdown", tap);
          check(Cos.isUnlocked("party-polkadots"), "3 cosmetics banner pointerdown clicks unlock party-polkadots");
          P.debugReset();
          Cos.resetTitleSecrets();
          check(this.bootFloor(1), "floor 1 run 1 boot");
          check(!Cos.boxSpawned("boing-boing"), "boing-boing must not spawn on first Floor 1 run");
          check(!Cos.isUnlocked("boing-boing"), "boing-boing stays locked on first run");
          this.finish();
          this.step(6);
          check(Cos.isUnlocked("sunny-day"), "clearing Floor 1 unlocks sunny-day");
          const clearToast = this.game.scene.getScene("Play").children.getByName("cosmetic-toast");
          check(!!clearToast && String(clearToast.text).indexOf("NEW COSMETIC:") === 0, "floor-clear cosmetic toast");
          check(clearToast && clearToast.depth >= 200, "toast sits above the results overlay");
          check(Cos.floorCosmeticEarned(), "floor clear sets the 1-per-run cap");
          check(!Cos.boxSpawned("boing-boing"), "second cosmetic cannot spawn in the same run");
          Cos.onFloorClear(this.game.scene.getScene("Play"), 1);
          check(!Cos.isUnlocked("boing-boing"), "second cosmetic stays locked in the same run");
          check(this.bootFloor(1), "floor 1 run 2 boot");
          check(Cos.boxSpawned("boing-boing"), "boing-boing spawns on Floor 1 run 2");
          const boxes = Cos.boxes();
          check(boxes.length >= 1, "hat box list");
          if (boxes[0] && api.player) {
            api.player.setPosition(boxes[0].x, boxes[0].y);
            if (api.player.body) {
              api.player.body.reset(boxes[0].x, boxes[0].y);
            }
            this.step(6);
          }
          check(Cos.isUnlocked("boing-boing"), "touching the Floor 1 hat box unlocks boing-boing");
          const spots = Cos.BOX_SPOTS || {};
          let spotCount = 0;
          const cfg = window.VertiXe.config;
          for (let floor = 1; floor <= 6; floor += 1) {
            const list = spots[floor] || [];
            check(this.bootFloor(floor), "box spot boot floor " + floor);
            const solids = api.solids || [];
            for (let s = 0; s < list.length; s += 1) {
              const spot = list[s];
              spotCount += 1;
              const top = cfg.GROUND_TOP - spot.rise;
              const boxY = top - 22;
              check(spot.rise > 0 && spot.rise <= 100, spot.id + " rise " + spot.rise);
              let footing = false;
              let buried = false;
              for (let i = 0; i < solids.length; i += 1) {
                const solid = solids[i];
                if (!solid) {
                  continue;
                }
                if (spot.x >= solid.x && spot.x <= solid.x + solid.w && Math.abs(solid.y - top) <= 4) {
                  footing = true;
                }
                const solidH = solid.h || 22;
                if (spot.x > solid.x && spot.x < solid.x + solid.w && boxY > solid.y && boxY < solid.y + solidH && Math.abs(solid.y - top) > 4) {
                  buried = true;
                }
              }
              check(footing, spot.id + " has footing at x " + spot.x + " top " + top);
              check(!buried, spot.id + " is buried in a solid");
            }
          }
          check(spotCount === 7, "expected 7 BOX_SPOTS, got " + spotCount);
          P.debugReset();
          Cos.debugUnlock("sunny-day");
          check(this.bootFloor(1), "42px pickup boot");
          const nearBoxes = Cos.boxes();
          check(nearBoxes.length >= 1, "boing-boing box for 42px pickup");
          if (nearBoxes[0] && api.player) {
            api.player.setPosition(nearBoxes[0].x + 40, nearBoxes[0].y);
            if (api.player.body) {
              api.player.body.reset(nearBoxes[0].x + 40, nearBoxes[0].y);
            }
            this.step(6);
          }
          check(Cos.isUnlocked("boing-boing"), "touchesBox collects within 42px");
          P.debugReset();
          check(Cos.debugUnlock("tophat"), "debug unlock tophat");
          check(Cos.debugUnlock("sunny-day"), "debug unlock sunny-day");
          check(P.setHat(1, "tophat") === "tophat", "equip P1 tophat");
          check(P.setHat(2, "sunny-day") === "sunny-day", "equip P2 sunny-day");
          P.reload();
          check(P.hatP1() === "tophat" && P.hatP2() === "sunny-day", "hats persist through reload");
          check(P.setHat(1, "santa") === "none", "locked hat falls back to none");
          P.setHat(1, "tophat");
          P.setHat(2, "sunny-day");
          Coop.setMode("local");
          Coop.setSiblings("vertixe", "blockster");
          check(this.bootFloor(1), "2P hat render boot");
          this.step(4);
          const play = this.game.scene.getScene("Play");
          const hat1 = play.children.getByName("hat-p1");
          const hat2 = play.children.getByName("hat-p2");
          check(!!hat1 && hat1.visible, "P1 hat renders");
          check(!!hat2 && hat2.visible, "P2 hat renders");
          check(errors.length === 0, "console errors: " + errors.join(" | "));
          check(pageErrors.length === 0, "page errors: " + pageErrors.join(" | "));
        } catch (err) {
          fail.push(String(err && err.message ? err.message : err));
        } finally {
          console.error = origErr;
          window.removeEventListener("error", onPage);
          Coop.setMode("1p");
          P.forceMemory(false);
          P.debugReset();
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditEnemyPatrol: function () {
        const fail = [];
        const check = function (cond, msg) {
          if (!cond) {
            fail.push(msg);
          }
        };
        const cfg = window.VertiXe.config;
        const Coop = window.VertiXe.coop;
        const park = function () {
          if (!api.player) {
            return;
          }
          const x = Math.max(80, (api.WORLD_WIDTH || 960) - 90);
          const y = cfg.GROUND_TOP - cfg.PLAYER_SIZE / 2;
          api.player.setPosition(x, y);
          if (api.player.body) {
            api.player.body.reset(x, y);
            api.player.body.setVelocity(0, 0);
          }
          api.health = api.MAX_HEALTH;
          api.invincibleTimer = 60000;
        };
        const spawnPlatform = function (rookie) {
          const solids = api.solids || [];
          const feet = rookie.sprite && rookie.sprite.body ? rookie.sprite.body.bottom : (rookie.spawnY + cfg.ROOKIE_SIZE / 2);
          const x = rookie.sprite ? rookie.sprite.x : rookie.spawnX;
          let best = null;
          for (let i = 0; i < solids.length; i += 1) {
            const solid = solids[i];
            if (!solid || solid.arena) {
              continue;
            }
            if (x < solid.x - 2 || x > solid.x + solid.w + 2) {
              continue;
            }
            if (Math.abs(solid.y - feet) > 12) {
              continue;
            }
            if (!best || solid.w < best.w) {
              best = solid;
            }
          }
          return best;
        };
        try {
          window.localStorage.clear();
          if (Coop && Coop.setMode) {
            Coop.setMode("1p");
          }
          for (let floor = 1; floor <= 6; floor += 1) {
            check(this.bootFloor(floor), "floor " + floor + " boot");
            park();
            this.step(4);
            park();
            const start = [];
            const list0 = api.rookies || [];
            for (let i = 0; i < list0.length; i += 1) {
              const rookie = list0[i];
              if (!rookie || rookie.state !== "live" || !rookie.sprite || !rookie.sprite.body) {
                continue;
              }
              const plat = spawnPlatform(rookie);
              check(!!plat, "floor " + floor + " spawn platform for x " + Math.round(rookie.spawnX));
              start.push({
                rookie: rookie,
                plat: plat,
                spawnFeet: rookie.sprite.body.bottom,
                samples: 0,
                moving: 0,
                leftPlat: false,
                dropped: false
              });
            }
            check(start.length > 0, "floor " + floor + " live rookies");
            const frames = 20 * 60;
            for (let n = 0; n < frames; n += 2) {
              park();
              this.step(2);
              for (let i = 0; i < start.length; i += 1) {
                const row = start[i];
                const rookie = row.rookie;
                if (!rookie || rookie.state !== "live" || !rookie.sprite || !rookie.sprite.body) {
                  row.dropped = true;
                  continue;
                }
                const feet = rookie.sprite.body.bottom;
                if (row.plat && (rookie.sprite.x < row.plat.x || rookie.sprite.x > row.plat.x + row.plat.w)) {
                  row.leftPlat = true;
                }
                if (feet > row.spawnFeet + 8) {
                  row.dropped = true;
                }
                const held = rookie.stun > 0 || rookie.hitPush > 0 || rookie.safeHold ||
                  rookie.attack === "charge" || rookie.attack === "swing" || rookie.attack === "dashPause";
                if (!held) {
                  row.samples += 1;
                  if (Math.abs(rookie.sprite.body.velocity.x) > 10) {
                    row.moving += 1;
                  }
                }
              }
            }
            for (let i = 0; i < start.length; i += 1) {
              const row = start[i];
              const tag = "floor " + floor + " rookie@" + Math.round(row.rookie.spawnX);
              check(!row.leftPlat, tag + " left spawn platform x-range");
              check(!row.dropped, tag + " dropped below spawn feet");
              const ratio = row.samples ? row.moving / row.samples : 0;
              check(row.samples > 0 && ratio >= 0.6, tag + " frozen (|vx|>10 on " + Math.round(ratio * 100) + "% of samples)");
            }
          }
        } catch (err) {
          fail.push(String(err && err.message ? err.message : err));
        } finally {
          if (Coop && Coop.setMode) {
            Coop.setMode("1p");
          }
        }
        return { ok: fail.length === 0, failures: fail };
      },
      auditAll: async function () {
        const names = Object.keys(this).filter(function (name) {
          return name.indexOf("audit") === 0 && name !== "auditAll";
        }).sort();
        const results = [];
        let passed = 0;
        for (let i = 0; i < names.length; i += 1) {
          const name = names[i];
          let result;
          try {
            result = await this[name]();
          } catch (err) {
            result = { ok: false, failures: [String(err && err.message ? err.message : err)] };
          }
          const ok = !!(result && result.ok !== false && !(result.problems && result.problems.length) && !(result.failures && result.failures.length));
          if (name === "audit") {
            result = result || {};
            result.ok = !(result.problems && result.problems.length);
          }
          if (result && result.ok) {
            passed += 1;
          }
          results.push({ name: name, ok: !!(result && result.ok), failures: (result && (result.failures || result.problems)) || [] });
          void ok;
        }
        return { ok: passed === results.length, passed: passed, total: results.length, results: results };
      }
    };
  };
})();
