# Hey, Su Dongpo! · 寻苏记

[Try the demo](https://felixliu203.github.io/Xunsuji_Hey_SuDongpo/There_comes_the_foodie/index.html)

[中文](./README.md) · **English**

*Hey, Su Dongpo!* is a hand-drawn, interactive journey through the life and writings of Su Shi, better known as Su Dongpo. 

Trace his travels on an illustrated map and step into the everyday world he describes in his writing.

![Homepage](./docs/homepage.jpg)

The first playable chapter, **There Comes the Foodie**, is set in Huangzhou. Read Su Dongpo’s recipes and try your hand at fish soup or Dongpo’s vegetable soup in a virtual kitchen. The demo is in Chinese.

![A hand-drawn kitchen with a fish on the cutting board and Su Dongpo’s recipe open on the right.](./docs/kitchen.jpg)

## Why Su Dongpo?

For all his extraordinary talents, Su Dongpo has always struck me as wonderfully down-to-earth. We still recite his poems and are won over by his charisma even a thousand years later. 

The whole point of this project is to get you curious about Su Dongpo, to help feel and understand him through interactive reading. And on a difficult day, you might find some comfort in his outlook on life.

## Explore Huangzhou

| The map | Friends and stories |
| --- | --- |
| ![Huangzhou and other places on the illustrated map](./docs/map.jpg) | ![A portrait of Chen Zao and a story about his friendship with Su Dongpo](./docs/collection.jpg) |
| Scroll across the map to follow Su Dongpo’s travels. Only Huangzhou is open in this demo. | Choose 收集 (Collection) from the scroll in the top right to meet two of Su Dongpo’s friends, Chen Zao and Li Qiao. |

On the title screen, select **开始进入 (Start) → 黄州 (Huangzhou) → 美食家问世 (There Comes the Foodie)**. A desktop browser works best. On a phone, turn the screen sideways.

- **Read as you cook.** Switch between the original recipes, modern Chinese translations, and notes as you prepare your ingredients. You can turn the page without losing anything on the stove or cutting board.
- **Experiment.** The kitchen waits until you select 完成 (Finish) to check your dish. If an ingredient is missing, you can add it and try again. Mixing the two recipes might even unlock a hidden achievement.
- **Keep a reading journal.** Select 记一笔 (Jot a note) to save a thought about the text you’re reading. Notes and achievements stay in your browser. Refreshing the page resets the kitchen.

## From a class project to the web

This project  started as a small idea for a course assignment back in my undergrad days. I built the original prototype in Axure and drew every background and nearly every interface element by hand. 

Thanks to GPT6.3 Astra, the little thought became a playable web demo.

Even for a inpersonal attempt, both the idea and the execution are still pretty rough. All the feedback and suggestions are very welcome!



## Run locally

This repository contains a static site built with HTML, CSS, and vanilla JavaScript. It can be published directly to GitHub Pages. No build step or package installation is required. If you have Python 3, run the following command from the repository root.

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/` in your browser.

## Repository layout

| Path | Contents |
| --- | --- |
| [index.html](./index.html) | Site entry point |
| [There_comes_the_foodie/](./There_comes_the_foodie/) | Main interface, styles, and artwork. See [content.js](./There_comes_the_foodie/content.js) for the texts and [kitchen.js](./There_comes_the_foodie/kitchen.js) for the cooking rules. |
| [shared/](./shared/) | Display settings and related assets |
| [docs/](./docs/) | Screenshots for both versions of the README |

