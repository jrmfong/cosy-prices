# Cosy Prices

Cosy Prices is a static website. It shows live Cosy Octopus electricity rates for each UK region. The default region is South East England (region J).

Website: https://jrmfong.github.io/cosy-prices/

## Features

### Prices (index.html)

- The rate now, the next rate, and the next Cosy window with a countdown.
- Today's Cosy, Standard and Peak rates, and the standing charge.
- A chart and a list of the price periods for today and tomorrow.
- A switch for Cosy (variable) or Cosy 12M Fixed, and a list of regions. The site keeps your choices.

### Appliance optimiser (index.html)

The optimiser tells you how many hours to delay the start of an appliance, to get the lowest cost. For each appliance, you set:

- the run time
- the power (optional, for a cost estimate)
- whether the delay timer counts to the start or to the end of the cycle
- the maximum delay
- the times of day when the appliance can run

The site keeps your list of appliances in your browser.

### Tariff comparison (compare.html)

The comparison shows what you would pay on each tariff, for your own electricity use. It uses the periods: last week, last month, last 3 months, last 6 months and last year. It can use the prices at the time, or today's prices.

To use the comparison:

1. Sign in to your Octopus account.
2. Copy your API key from https://octopus.energy/dashboard/new/accounts/personal-details/api-access/.
3. Paste the key on the comparison page, and select **Compare**.

The page finds your account number from the key. Then it downloads your smart meter readings.

## How the site protects your API key

- The page sends the key only to `api.octopus.energy`, over HTTPS. A strict Content Security Policy blocks all other connections. The site has no third-party code.
- The site never saves the key. It does not put the key in cookies, browser storage or the URL. The page clears the input box at once. It discards the key after the readings download.
- Your browser's password manager can save the key, if you agree. The password manager keeps the key, not the website.
- The page saves the account number, meter number, tariff history and meter readings in browser storage. It does this to show your results after a refresh. It does not save the key. **Clear saved data** deletes this data.
- The page does not operate inside the frame of another site.

## Rate limits

The site sends all requests to the Octopus API through `limiter.js`. The limiter permits approximately 4 requests each second. It permits not more than 4 requests at the same time. If Octopus replies that it is busy, the limiter waits and tries again. The **↻ Refresh** and **Compare** buttons have a wait time of 30 seconds.

## Keep secrets out of the repository

A check stops commits and pushes that contain something like an Octopus API key.

To turn on the check before each commit, run this command one time in your copy of the repository:

    git config core.hooksPath .githooks

The GitHub Actions workflow `secret-scan.yml` also does the check on each push.

## Run the site on your computer

1. Open a terminal in this folder.
2. Run this command:

       python3 -m http.server 8000

3. Open http://localhost:8000 in a browser.

## Publish the site

Upload all the files in this folder to a static web host. The site has no build step.

The site uses these files: `index.html`, `compare.html`, `styles.css`, `limiter.js`, `app.js`, `optimiser.js`, `compare.js`, `site.webmanifest`, `favicon.svg` and the PNG icon files.

## Notes

- The site gets the newest Cosy products from the Octopus API. When Octopus releases a new product version, the site uses it automatically.
- The fixed-plan prices are the current offer. If you fixed your prices before, your prices can be different.
- To change the default region, edit `DEFAULT_REGION` at the top of `app.js`.

## Credits

This site uses ideas from [AgileBuddy](https://agilebuddy.uk/), an independent site for Octopus Energy customers. The ideas for the appliance optimiser and the tariff comparison come from AgileBuddy's tools. These ideas include the result columns, the allowed time slots and the start or finish delay timers. The code in this repository is new. It does not copy AgileBuddy's code.

## Design decisions

The architecture decision records in [docs/adr](docs/adr/README.md) give the important decisions about this site, and the reasons for them.
