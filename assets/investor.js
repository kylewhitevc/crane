/* CRANE — investor model. One calculator, no dependencies.
   Every output is derived from the inputs; nothing is fetched. */
(function () {
  'use strict';

  var root = document.getElementById('calc');
  if (!root) return;

  var ids = ['price', 'win', 'prize', 'plays', 'capex', 'ops', 'fee', 'episodes', 'data', 'include'];
  var el = {};
  ids.forEach(function (id) { el[id] = document.getElementById(id); });

  function num(id) { return parseFloat(el[id].value); }
  function money(n, d) {
    if (!isFinite(n)) return '—';
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function pct(n) { return (n * 100).toFixed(1) + '%'; }
  function compact(n) {
    if (!isFinite(n)) return '—';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'k';
    return '$' + Math.round(n);
  }

  function compute() {
    var price = num('price');
    var winRate = num('win') / 100;
    var prize = num('prize');
    var plays = num('plays');
    var capex = num('capex');
    var ops = num('ops');
    var fee = num('fee') / 100;
    var episodes = num('episodes');
    var dataPrice = num('data');
    var withData = el.include.checked;

    var dataRev = withData ? episodes * dataPrice : 0;
    var revenue = price + dataRev;
    var prizeCost = winRate * prize;
    var feeCost = price * fee;
    var cost = prizeCost + ops + feeCost;
    var gp = revenue - cost;
    var margin = revenue > 0 ? gp / revenue : 0;
    var gpDay = gp * plays;
    var gpMonth = gpDay * 30;
    var payback = gpDay > 0 ? capex / gpDay : Infinity;
    var annualEpisodes = plays * 365 * episodes;

    return {
      price: price, winRate: winRate, prize: prize, plays: plays, capex: capex,
      ops: ops, fee: fee, episodes: episodes, dataPrice: dataPrice, withData: withData,
      dataRev: dataRev, revenue: revenue, prizeCost: prizeCost, feeCost: feeCost,
      cost: cost, gp: gp, margin: margin, gpDay: gpDay, gpMonth: gpMonth,
      payback: payback, annualEpisodes: annualEpisodes
    };
  }

  function set(name, value) {
    var node = root.querySelector('[data-out="' + name + '"]');
    if (node) node.textContent = value;
  }

  function render() {
    var m = compute();

    set('price', money(m.price, 2));
    set('win', (m.winRate * 100).toFixed(1) + '%');
    set('prize', money(m.prize, 2));
    set('plays', String(m.plays));
    set('capex', money(m.capex));
    set('ops', money(m.ops, 2));
    set('fee', (m.fee * 100).toFixed(1) + '%');
    set('episodes', String(m.episodes));
    set('data', money(m.dataPrice, 2));

    set('revenue', money(m.revenue, 2));
    set('prize-cost', money(m.prizeCost, 2));
    set('fee-cost', money(m.feeCost, 2));
    set('ops-cost', money(m.ops, 2));
    set('cost', money(m.cost, 2));
    set('gp', money(m.gp, 2));
    set('margin', pct(m.margin));
    set('gp-day', money(m.gpDay));
    set('gp-month', money(m.gpMonth));
    set('payback', isFinite(m.payback) ? Math.round(m.payback) + ' days' : '—');
    set('data-rev', m.withData ? money(m.dataRev, 2) : 'excluded');

    var mode = root.querySelector('[data-out="mode"]');
    if (mode) mode.textContent = m.withData ? 'WITH DATA LICENSING' : 'COIN-OP ONLY';

    var fleet = root.querySelectorAll('[data-fleet]');
    for (var i = 0; i < fleet.length; i++) {
      var n = parseInt(fleet[i].getAttribute('data-fleet'), 10);
      var gpCell = fleet[i].querySelector('[data-fleet-gp]');
      var epCell = fleet[i].querySelector('[data-fleet-ep]');
      if (gpCell) gpCell.textContent = compact(m.gpMonth * n * 12);
      if (epCell) epCell.textContent = (m.annualEpisodes * n / 1e6).toFixed(1) + 'M';
    }
  }

  ids.forEach(function (id) {
    if (el[id]) el[id].addEventListener('input', render);
  });

  render();
})();
