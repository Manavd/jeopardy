# jeopardy
Jeopardy game night

Browser games for a group, with phones as controllers: Jeopardy, 20 Questions, Exploding Kittens, Pinpoint and Far Out. No build step and no paid services.

- `index.html` and `index-*.js`: home page, Jeopardy, 20 Questions, Exploding Kittens
- `geo.html` and `geo-*.js`: Pinpoint
- `jeopardy-bank.js`: Jeopardy's own categories, mixed with live trivia. The comment at the top explains how to add one. Once a category is played, it sits out for the next five games
- `far-out.html` and `far-out-app.js`: Far Out. Its questions are in `far-out-bank.js`, where the comment at the top explains how to add one. Sources and licenses for the longer lists are in `far-out-sources.txt`
- Tests: `node --test tests/*.test.cjs`
