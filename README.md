# MovieGuessr

A daily movie quiz inspired by [AniGuessr](https://aniguessr.com/): Screenshot, Cast, Soundtrack, Quote and Moviedle.

Play it at https://daniilique.github.io/movieguesser/. Every push to `main` is tested and published there.

    npm install
    npm run dev      # play locally
    npm test
    npm run build    # static site in dist/, works on any static host

There is no server. Progress is kept in the browser, and everyone gets the same films on the same day.

## Adding films

1. At the end of `scripts/movies.txt`, add a line with a future date, such as `@ 2027-01-15`, then your films below it: `title|year|quote|artist - track` (the last two can be empty). They join the daily draw on that date.
2. Add the title to a genre line in `scripts/genres.txt`.
3. If it's easy or hard, add it to `scripts/levels.txt`. Each daily game deals one easy, one medium and one hard film.
4. For Screenshot, add three image URLs to `scripts/frames.json` under the film's IMDb id, hardest first. Check them by eye: trailers contain title cards.
5. Run `npm run data`. Responses are cached in `.cache/`; delete it to refresh everything.

Adding films this way leaves earlier days as they were. Editing films already in the list, or their levels, can change past days.

## Media

Images and music are linked, not stored: YouTube trailer thumbnails, Wikimedia Commons portraits and Apple Music previews.
They belong to their owners.
