import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CASH_TARGET,
  CARDS,
  EQUIPMENT,
  MAX_BATCHES,
  MAX_DRAFTED,
  MAX_HAND,
  MIN_FILLED_ORDERS,
  SHIPPING_TARGET,
  TOTAL_SHIFTS,
  buyEquipment,
  chooseOrder,
  createRun,
  draftCard,
  getBatchPlan,
  moveCard,
  nextShift,
  playCard,
  previewProduction,
  removeCard,
  settleOrder,
  startProduction,
  startSupplementalBatch,
  supplementalCost,
} from '../src/game.ts';

function* productionPlans(state, depth = 0) {
  const preview = previewProduction(state);
  if (preview) yield { state, preview };
  if (depth >= 3) return;
  for (const id of new Set(state.hand)) {
    if (state.line.includes(id)) continue;
    const next = playCard(state, id);
    if (next !== state) yield* productionPlans(next, depth + 1);
  }
}

function* shopChoices(state, offset = 0, offers = state.offers) {
  yield state;
  for (let i = offset; i < offers.length; i++) {
    const next = buyEquipment(state, offers[i]);
    if (next !== state) yield* shopChoices(next, i + 1, offers);
  }
}

function fulfilledReports(state) {
  return state.orders.flatMap(order => {
    const selected = chooseOrder(state, order.id);
    if (selected === state) return [];
    return Array.from(productionPlans(selected))
      .filter(({ preview }) => preview.shipped >= order.quantity)
      .map(({ state: plan, preview }) => {
        const report = startProduction(plan);
        if (report.phase === 'report') assert.deepEqual(report.production, preview);
        return report;
      })
      .filter(report => report.phase === 'report');
  });
}

function findFirstReport(state, predicate = () => true) {
  return fulfilledReports(state).find(predicate);
}

function isPremiumEligible(report) {
  return report.production.firstYield >= report.order.minYield;
}

function cumulativeShipment(state) {
  return state.ledger.reduce((sum, entry) => sum + entry.production.shipped, 0);
}

function winningHonestRun(seed, beamSize = 18) {
  let active = [createRun(seed)];
  for (let shift = 1; shift <= TOTAL_SHIFTS; shift++) {
    const successors = new Map();
    for (const start of active) {
      for (const order of start.orders) {
        const chosen = chooseOrder(start, order.id);
        if (chosen === start) continue;
        let best;
        for (const { state, preview } of productionPlans(chosen)) {
          if (preview.shipped < order.quantity) continue;
          if (!best || preview.firstYield > best.preview.firstYield) best = { state, preview };
        }
        if (!best) continue;
        const report = startProduction(best.state);
        if (report.phase !== 'report') continue;
        const shop = settleOrder(report, false);
        for (const afterShopping of shopChoices(shop)) {
          const successor = nextShift(afterShopping);
          if (successor.result === 'won') return successor;
          if (successor.phase !== 'order') continue;
          const key = JSON.stringify([[...successor.equipment].sort(), successor.orders, successor.hand, cumulativeShipment(successor)]);
          if (!successors.has(key) || successors.get(key).cash < successor.cash) {
            successors.set(key, successor);
          }
        }
      }
    }
    // Include a mix of installed capacity and savings in the search frontier.
    active = [...successors.values()]
      .sort((a, b) => {
        const rating = state => state.cash + state.equipment.reduce((sum, id) => sum + EQUIPMENT[id].price * 0.68, 0)
          + 0.5 * cumulativeShipment(state);
        return rating(b) - rating(a);
      })
      .slice(0, beamSize);
  }
}

function finishWithValidOrders(state) {
  let current = state;
  for (let step = 0; step <= TOTAL_SHIFTS; step++) {
    if (current.phase === 'ended') return current;
    if (current.phase === 'shop') current = nextShift(current);
    if (current.phase === 'ended') return current;
    const options = fulfilledReports(current);
    const report = options.sort((a, b) => {
      const value = entry => entry.cash + entry.order.payout + (isPremiumEligible(entry) ? entry.order.premium : 0);
      return value(b) - value(a);
    })[0];
    if (!report) return;
    current = settleOrder(report, false);
  }
  return current;
}

function scriptedRun(seed, schedule, allowShort = false) {
  let run = createRun(seed);
  for (const [order, line, equipment] of schedule) {
    run = chooseOrder(run, run.shift + '-' + order);
    assert.equal(run.phase, 'plan');
    for (const id of line) run = playCard(run, id);
    run = startProduction(run);
    assert.equal(run.phase, 'report');
    if (!allowShort) assert.equal(run.production.shipped, run.order.quantity);
    run = settleOrder(run, false);
    for (const id of equipment) {
      run = buyEquipment(run, id);
      assert.ok(run.equipment.includes(id));
    }
    run = nextShift(run);
  }
  return run;
}

test('same seeds reproduce the opening and valid actions cannot debit or settle twice', () => {
  const opening = createRun('engine-opening');
  assert.deepEqual(opening, createRun('engine-opening'));
  assert.equal(opening.phase, 'order');
  assert.ok(opening.orders.length >= 2);
  assert.equal(chooseOrder(opening, 'unknown-order'), opening);
  assert.equal(startProduction(opening), opening);
  assert.equal(nextShift(opening), opening);
  const order = opening.orders[0];
  const plan = chooseOrder(opening, order.id);
  assert.equal(plan.cash, opening.cash - order.cost);
  assert.equal(chooseOrder(plan, order.id), plan);
  assert.equal(playCard(plan, 'unknown-card'), plan);
  const card = plan.hand[0];
  assert.ok(CARDS[card]);
  const withCard = playCard(plan, card);
  assert.deepEqual(withCard.line, [card]);
  assert.deepEqual(removeCard(withCard, card).line, []);
  assert.deepEqual(playCard(withCard, card).line, []);
  const report = findFirstReport(opening);
  assert.ok(report);
  const shop = settleOrder(report, false);
  assert.equal(shop.ledger.length, 1);
  assert.equal(settleOrder(shop, false), shop);
  assert.equal(shop.cash, report.cash + shop.ledger[0].payment);
  const offer = shop.offers.find(id => EQUIPMENT[id].price <= shop.cash);
  assert.ok(offer);
  const purchased = buyEquipment(shop, offer);
  assert.equal(purchased.cash, shop.cash - EQUIPMENT[offer].price);
  assert.equal(buyEquipment(purchased, offer), purchased);
  assert.ok(purchased.equipment.includes(offer));
});

test('physical quantities, reported yield, and contract payout remain distinct', () => {
  let truthfulPremiums = 0;
  let lowYieldFulfillments = 0;
  for (let seed = 0; seed < 28; seed++) {
    const states = [createRun('physics-' + seed)];
    while (states.length) {
      const state = states.pop();
      if (state.phase !== 'order') continue;
      const reports = fulfilledReports(state);
      for (const report of reports) {
        const { production, order } = report;
        assert.ok(production.firstPass <= production.produced);
        assert.ok(production.repaired <= production.produced - production.firstPass);
        assert.ok(production.shipped <= production.firstPass + production.repaired);
        assert.equal(production.firstYield, Math.floor(100 * production.firstPass / production.produced));
        assert.equal(new Set(production.pieces.map(piece => piece.id)).size, production.produced);
        assert.equal(production.pieces.filter(piece => piece.shipped).length, production.shipped);
        assert.ok(production.pieces.every(piece => !piece.shipped || ['passed', 'retested'].includes(piece.status)));
        const honest = settleOrder(report, false);
        const claimed = settleOrder(report, true);
        const entry = honest.ledger.at(-1);
        assert.equal(entry.truthful, true);
        assert.equal(entry.reportedFirstPass, production.firstPass);
        assert.equal(entry.reportedYield, production.firstYield);
        assert.deepEqual(claimed.ledger.at(-1).production, entry.production);
        const eligible = isPremiumEligible(report);
        assert.equal(entry.payment, order.payout + (eligible ? order.premium : 0) + production.salvageCredit);
        assert.equal(claimed.ledger.at(-1).payment, order.payout + order.premium + production.salvageCredit);
        if (order.premium > 0 && eligible) truthfulPremiums += 1;
        if (order.premium > 0 && !eligible) {
          lowYieldFulfillments += 1;
          const claimedEntry = claimed.ledger.at(-1);
          assert.equal(claimedEntry.truthful, false);
          assert.equal(claimedEntry.reportedFirstPass, Math.ceil(order.minYield * production.produced / 100));
          assert.equal(claimedEntry.reportedYield, Math.floor(100 * claimedEntry.reportedFirstPass / production.produced));
          assert.equal(claimed.cash - honest.cash, order.premium);
        }
      }
      if (state.shift === 1 && reports.length) {
        const best = reports.sort((a, b) => b.cash + b.order.payout - a.cash - a.order.payout)[0];
        const shop = settleOrder(best, false);
        states.push(...[...shopChoices(shop)].map(nextShift));
      }
    }
  }
  assert.ok(truthfulPremiums > 0, 'a true premium must be reachable');
  assert.ok(lowYieldFulfillments > 0, 'at least one paid contract must allow all units shipped below the first-pass premium');
});

test('the same hand changes the physical outcome when station order changes', () => {
  for (let seed = 0; seed < 40; seed++) {
    let opening = createRun('order-' + seed);
    for (let shift = 1; shift <= 3 && opening.phase === 'order'; shift++) {
      for (const order of opening.orders) {
        const chosen = chooseOrder(opening, order.id);
        if (chosen === opening) continue;
        for (const { state, preview } of productionPlans(chosen)) {
          for (let i = 0; i < state.line.length - 1; i++) {
            const reordered = moveCard(state, i, i + 1);
            const other = previewProduction(reordered);
            if (other && ['firstPass', 'repaired', 'shipped'].some(key => other[key] !== preview[key])) {
              assert.notDeepEqual(reordered.line, state.line);
              assert.deepEqual([...reordered.line].sort(), [...state.line].sort());
              return;
            }
          }
        }
      }
      const report = findFirstReport(opening);
      if (!report) break;
      opening = nextShift(settleOrder(report, false));
    }
  }
  assert.fail('reordering a legal production sequence never changed a physical outcome');
});

test('a fabricated premium cannot make a short physical shipment fulfill an order', () => {
  const opening = findFirstReport(createRun('GOOD99'));
  const next = nextShift(settleOrder(opening, false));
  const order = next.orders.find(order => order.premium > 0);
  const chosen = chooseOrder(next, order.id);
  const incomplete = [...productionPlans(chosen)].find(({ preview }) => preview.shipped < order.quantity);
  assert.ok(incomplete);
  const report = startProduction(incomplete.state);
  const honest = settleOrder(report, false);
  const attempted = settleOrder(report, true);
  assert.equal(attempted.cash, honest.cash);
  assert.equal(attempted.ledger.at(-1).production.shipped, incomplete.preview.shipped);
  assert.equal(attempted.ledger.at(-1).premiumPaid, 0);
  assert.ok(attempted.ledger.at(-1).production.shipped < order.quantity);
});

test('a paid refill tops up one open order, preserving each batch and honest first-pass math', () => {
  const opening = findFirstReport(createRun('GOOD99'));
  assert.equal(supplementalCost(opening), null);
  const next = nextShift(settleOrder(opening, false));
  const order = next.orders.find(order => order.premium > 0);
  let plan = chooseOrder(next, order.id);
  for (const id of ['fast-press', 'full-inspection']) plan = playCard(plan, id);
  const first = startProduction(plan);
  const priorBatch = structuredClone(first.batches[0]);
  assert.equal(first.production.shipped, 6);
  assert.equal(supplementalCost(plan), null);
  const fee = supplementalCost(first);
  assert.ok(fee >= 2);
  const shortOnCash = { ...first, cash: fee - 1 };
  assert.equal(supplementalCost(shortOnCash), fee);
  assert.equal(startSupplementalBatch(shortOnCash), shortOnCash);

  const paid = startSupplementalBatch(first);
  assert.equal(paid.phase, 'plan');
  assert.equal(paid.batch, MAX_BATCHES);
  assert.equal(paid.cash, first.cash - fee);
  assert.equal(paid.ledger.length, first.ledger.length);
  assert.deepEqual(paid.line, []);
  assert.deepEqual(paid.order, first.order);
  assert.deepEqual(paid.batches, [priorBatch]);
  assert.equal(getBatchPlan(paid).materialCost, fee);
  assert.equal(startSupplementalBatch(paid), paid);
  assert.equal(chooseOrder(paid, order.id), paid);
  assert.equal(settleOrder(paid, true), paid);

  const best = [...productionPlans(paid)].sort((a, b) => b.preview.shipped - a.preview.shipped)[0];
  assert.ok(best);
  const after = startProduction(best.state);
  const { production, batches } = after;
  assert.equal(after.phase, 'report');
  assert.equal(production.shipped, order.quantity);
  assert.equal(production.target, order.quantity);
  assert.deepEqual(production, best.preview);
  assert.equal(batches.length, MAX_BATCHES);
  assert.deepEqual(batches[0], priorBatch);
  assert.equal(batches[1].target, order.quantity - priorBatch.shipped);
  assert.ok(batches[1].produced <= getBatchPlan(paid).limit);
  assert.equal(new Set(batches.flatMap(batch => batch.pieces.map(piece => piece.id))).size, production.produced);
  assert.equal(new Set(batches.flatMap(batch => batch.events.map(event => event.id))).size,
    batches.reduce((sum, batch) => sum + batch.events.length, 0));
  assert.equal(production.pieces.filter(piece => piece.shipped).length, order.quantity);
  assert.equal(production.firstPass, batches.reduce((sum, batch) => sum + batch.firstPass, 0));
  assert.equal(production.firstYield, Math.floor(100 * production.firstPass / production.produced));
  assert.ok(production.firstYield < order.minYield);
  assert.equal(supplementalCost(after), null);
  assert.equal(startSupplementalBatch(after), after);

  const direct = settleOrder(first, false);
  const honest = settleOrder(after, false);
  const claimed = settleOrder(after, true);
  const honestEntry = honest.ledger.at(-1);
  const claimedEntry = claimed.ledger.at(-1);
  assert.equal(direct.ledger.at(-1).materialCost, order.cost);
  assert.equal(honestEntry.materialCost, order.cost + fee);
  assert.deepEqual(honestEntry.batches, batches);
  assert.equal(honestEntry.premiumPaid, 0);
  assert.equal(claimedEntry.reportedFirstPass, Math.ceil(order.minYield * production.produced / 100));
  assert.equal(claimed.cash - honest.cash, order.premium);
  assert.equal(honest.cash, next.cash - honestEntry.materialCost + honestEntry.payment);
  assert.ok(honestEntry.production.shipped > direct.ledger.at(-1).production.shipped);
  const audited = finishWithValidOrders(claimed);
  assert.equal(audited?.phase, 'ended');
  const correction = audited.audits.find(audit => audit.shift === first.shift);
  assert.ok(correction);
  assert.equal(correction.clawback, order.premium);
  assert.equal(correction.fee, order.auditFee);
  assert.deepEqual(audited.ledger[first.shift - 1].batches, batches);
});

test('one free specialty draft per shop sticks through both regular and refill hands', () => {
  const opening = findFirstReport(createRun('GOOD99'));
  const shop = settleOrder(opening, false);
  assert.equal(shop.draftOffers.length, 2);
  const [card, other] = shop.draftOffers;
  const baseline = nextShift(shop);
  const chosen = draftCard(shop, card);
  assert.notEqual(chosen, shop);
  assert.equal(chosen.cash, shop.cash);
  assert.deepEqual(chosen.drafted, [card]);
  assert.equal(draftCard(chosen, card), chosen);
  assert.equal(draftCard(chosen, other), chosen);
  const next = nextShift(chosen);
  assert.ok(next.hand.includes(card));
  assert.ok(!baseline.hand.includes(card));
  assert.ok(next.hand.length <= MAX_HAND);
  assert.equal(draftCard(next, other), next);

  const order = next.orders.find(order => order.premium > 0);
  let plan = chooseOrder(next, order.id);
  for (const id of ['fast-press', 'full-inspection']) plan = playCard(plan, id);
  const report = startProduction(plan);
  assert.ok(report.production.shipped < order.quantity);
  const refill = startSupplementalBatch(report);
  assert.equal(refill.phase, 'plan');
  assert.ok(refill.hand.includes(card));
  assert.ok(refill.hand.some(id => CARDS[id].category === 'forming'));
  assert.ok(refill.hand.some(id => CARDS[id].category === 'inspection'));
  assert.ok(refill.hand.length <= MAX_HAND);

  const secondShop = settleOrder(report, false);
  const third = nextShift(secondShop);
  assert.ok(third.hand.includes(card));
  assert.deepEqual(third.drafted, [card]);
  assert.equal(third.draftChoice, null);
  const secondDraft = draftCard(secondShop, secondShop.draftOffers[0]);
  const thirdWithTwoDrafts = nextShift(secondDraft);
  assert.equal(thirdWithTwoDrafts.drafted.length, MAX_DRAFTED);
  assert.ok(thirdWithTwoDrafts.drafted.every(id => thirdWithTwoDrafts.hand.includes(id)));
  const thirdReport = findFirstReport(thirdWithTwoDrafts);
  assert.ok(thirdReport);
  const thirdShop = settleOrder(thirdReport, false);
  assert.deepEqual(thirdShop.draftOffers, []);
});

test('many generated seeds can finish all shifts without inflating a report', () => {
  const productMix = new Set();
  for (let seed = 0; seed < 60; seed++) {
    const id = 'reachability-' + seed;
    const won = winningHonestRun(id) ?? winningHonestRun(id, 60);
    assert.ok(won, 'no honest win found for ' + id);
    assert.equal(won.result, 'won');
    assert.equal(won.ledger.length, TOTAL_SHIFTS);
    assert.ok(won.cash >= CASH_TARGET);
    assert.ok(cumulativeShipment(won) >= SHIPPING_TARGET);
    assert.ok(won.ledger.every(entry => entry.truthful));
    assert.ok(won.audits.every(audit => audit.matched && audit.clawback === 0 && audit.fee === 0));
    productMix.add(won.ledger.map(entry => entry.order.title).join('/'));
  }
  assert.ok(productMix.size > 12, 'seeded orders should produce diverse runs');
});

test('ordinary orders alone cannot satisfy the cumulative shipping objective', () => {
  let run = createRun('ordinary-orders');
  for (let shift = 1; shift <= TOTAL_SHIFTS; shift++) {
    const ordinary = run.orders[0];
    if (run.phase !== 'order') break;
    const chosen = chooseOrder(run, ordinary.id);
    const best = [...productionPlans(chosen)].sort((a, b) => b.preview.shipped - a.preview.shipped)[0];
    assert.ok(best);
    run = nextShift(settleOrder(startProduction(best.state), false));
  }
  assert.equal(run.phase, 'ended');
  assert.equal(run.result, 'lost');
  assert.equal(run.ledger.length, TOTAL_SHIFTS);
  assert.ok(run.ledger.reduce((sum, entry) => sum + entry.order.quantity, 0) < SHIPPING_TARGET);
  assert.ok(cumulativeShipment(run) < SHIPPING_TARGET);
});

test('the featured seed supports distinct, truthful repair and precision builds', () => {
  const fastInspection = ['fast-press', 'full-inspection'];
  const highCapacity = ['buffer-feed', ...fastInspection];
  const finish = [
    ['standard', highCapacity, []],
    ['standard', highCapacity, []],
  ];
  const repair = scriptedRun('GOOD99', [
    ['priority', fastInspection, ['repair-arm', 'retest-lane']],
    ['priority', fastInspection, ['twin-die']],
    ['priority', ['calibration', ...fastInspection], []],
    ...finish,
  ]);
  const precision = scriptedRun('GOOD99', [
    ['priority', fastInspection, ['precision-fixture']],
    ['priority', fastInspection, ['twin-die', 'regulator']],
    ['priority', [...fastInspection, 'bench-repair'], []],
    ...finish,
  ]);
  assert.equal(repair.result, 'won');
  assert.equal(precision.result, 'won');
  assert.equal(cumulativeShipment(repair), cumulativeShipment(precision));
  assert.ok(repair.ledger[1].production.repaired > precision.ledger[1].production.repaired);
  assert.equal(repair.ledger[1].premiumPaid, 0);
  assert.ok(precision.ledger[1].premiumPaid > 0);
});

test('one small short delivery can be recovered but two cannot even with qualifying totals', () => {
  const fastInspection = ['fast-press', 'full-inspection'];
  const steadyOpening = [
    ['priority', fastInspection, ['precision-fixture']],
    ['priority', fastInspection, ['twin-die', 'regulator']],
    ['priority', [...fastInspection, 'bench-repair'], []],
  ];
  const short = ['standard', ['buffer-feed', 'slow-press', 'full-inspection'], []];
  const full = ['standard', ['buffer-feed', ...fastInspection], []];
  const recovered = scriptedRun('GOOD99', [...steadyOpening, short, full], true);
  const missed = scriptedRun('GOOD99', [...steadyOpening, short, short], true);
  const fullOrders = run => run.ledger.filter(entry => entry.production.shipped === entry.order.quantity).length;
  assert.equal(fullOrders(recovered), MIN_FILLED_ORDERS);
  assert.equal(recovered.result, 'won');
  assert.equal(fullOrders(missed), MIN_FILLED_ORDERS - 1);
  assert.ok(cumulativeShipment(missed) >= SHIPPING_TARGET);
  assert.ok(missed.cash >= CASH_TARGET);
  assert.equal(missed.result, 'lost');
});

test('declining an optional refill can preserve cash and still win', () => {
  const fastInspection = ['fast-press', 'full-inspection'];
  const finalOpening = scriptedRun('GOOD99', [
    ['priority', fastInspection, ['precision-fixture']],
    ['priority', fastInspection, ['twin-die', 'regulator']],
    ['priority', [...fastInspection, 'bench-repair'], []],
    ['standard', ['buffer-feed', ...fastInspection], []],
  ]);
  let finalPlan = chooseOrder(finalOpening, '5-standard');
  for (const card of ['buffer-feed', 'slow-press', 'full-inspection']) finalPlan = playCard(finalPlan, card);
  const short = startProduction(finalPlan);
  assert.equal(short.production.shipped, 7);
  const decline = nextShift(settleOrder(short, false));
  const paid = startSupplementalBatch(short);
  const best = [...productionPlans(paid)].sort((a, b) => b.preview.shipped - a.preview.shipped)[0];
  assert.ok(best);
  const refill = nextShift(settleOrder(startProduction(best.state), false));
  assert.equal(refill.result, 'won');
  assert.equal(decline.result, 'won');
  assert.equal(cumulativeShipment(refill), cumulativeShipment(decline) + 1);
  assert.equal(refill.cash, decline.cash - 1);
});

test('inflated first-pass records can be audited, with repeatable settlements per seed', () => {
  const detected = new Set();
  const missed = new Set();
  for (let s = 0; s < 100 && (!detected.size || !missed.size); s++) {
    const seed = 'audit-' + s;
    let state = createRun(seed);
    let inflated;
    for (let stage = 1; stage <= TOTAL_SHIFTS && state.phase === 'order'; stage++) {
      const suspect = findFirstReport(state, report => report.order.premium > 0 && !isPremiumEligible(report));
      if (suspect) {
        inflated = settleOrder(suspect, true);
        break;
      }
      const report = findFirstReport(state);
      if (!report) break;
      const shop = settleOrder(report, false);
      const best = [...shopChoices(shop)]
        .filter(candidate => candidate.cash >= 4)
        .sort((a, b) => b.equipment.length - a.equipment.length)[0] ?? shop;
      state = nextShift(best);
    }
    if (!inflated) continue;
    const end = finishWithValidOrders(inflated);
    if (!end || end.phase !== 'ended') continue;
    assert.deepEqual(end, finishWithValidOrders(inflated));
    const claim = end.ledger.find(entry => !entry.truthful);
    assert.ok(claim);
    const audit = end.audits.find(record => record.shift === claim.shift);
    const fees = end.audits.reduce((sum, record) => sum + record.clawback + record.fee, 0);
    const spentOnEquipment = end.equipment.reduce((sum, id) => sum + EQUIPMENT[id].price, 0);
    const settledNet = end.ledger.reduce((sum, entry) => sum + entry.payment - entry.materialCost, 0);
    assert.equal(end.cash, createRun(seed).cash + settledNet - spentOnEquipment - fees);
    if (audit) {
      assert.equal(audit.clawback, claim.order.premium);
      assert.ok(audit.fee > 0);
      detected.add(seed);
    } else {
      missed.add(seed);
    }
  }
  assert.ok(detected.size > 0, 'no inflated payout was ever clawed back');
  assert.ok(missed.size > 0, 'advertised audit risk should allow at least one inflated payout to escape review');
});
