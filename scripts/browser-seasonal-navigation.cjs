const eventsTab = '.lz-top [data-screen="events"]';

async function openSeason(page, season, input = 'click') {
  const activate = locator => input === 'keyboard' ? locator.press('Enter') : locator[input]();
  const events = page.locator(eventsTab);
  const legacy = page.locator(`.lz-top [data-screen="${season}"]`);
  if (await legacy.count() && !await events.count()) {
    await activate(legacy);
    return;
  }
  await activate(events);
  await activate(page.locator(`.rf-event-card button[data-screen="${season}"]`));
}

module.exports = { openSeason };
