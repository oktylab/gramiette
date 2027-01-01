# Front end

## Rules

### 1. Adding a screen

**Do:** Take the endpoint first, put the screen into its feature with its texts in `src/shared/i18n/messages/`, give it a page in `src/app/` that only names it and a line in the table of `src/frontend/features/shell/services/`, put what it calculates or words into `utils`, without React, walk through the page in `tests/frontend/pages/`, and look at it at 320 and 390 px, on a tablet, in both languages and themes and with text at 200 %.
**Why:** A screen can then be changed or taken out without touching what others share, and a long French word beside a switch at 320 px is where a row breaks first.

### 2. One system knows one thing of the browser

**Do:** Reach storage, the phone, the address, the network and the finger only through the folder of `src/frontend/services/` made for it, and extend that folder when it lacks something, with the answer of a browser that has no such thing and a stand-in in `tests/plugins/stubs/`.
**Why:** Every page also opens in a browser, where nothing of the phone is there, and a call past the folder had to be replaced by hand in every test.

### 3. What lives longer than a screen is an object

**Do:** Write a class with `now()` and `subscribe`, keep its one object in its file, and read it with `useSyncExternalStore`.
**Why:** A screen is thrown away and drawn again at any time while a recording has to go on, and a variable of a module is seen by nobody and carries one test into the next.

### 4. TanStack Query holds the data

**Do:** Write a question or a change as an entry of a table in `src/frontend/queries/`, and use the hooks of the library on it as its documentation shows: `useSuspenseQuery` for what the part is made of, `useQuery` for what may come a moment later and moves nothing, `useMutation` for a change. The table says what a change makes old, with a line of `src/frontend/config/query/queryOutdates.ts` as `meta.invalidates`, and what shows at once, with `onMutate`, `onError` and a `scope`, as `diaryMutations.changeDay` does; the part adds what follows for the person, in `onSuccess`, and replaces nothing of the table. Begin a key with the contract and the endpoint, and take how long an answer is kept from `QUERY_KINDS`. Give a question that takes a state of its own part that state through `useDeferredValue`. Ask with `ask` alone only for what no screen shows, as the reminders of the phone do.
**Why:** A screen that lists what else to ask again forgets the one that was added after it, quick taps were lost where each place saved in its own way, and a part that asks with its own state turns grey at every tap instead of keeping the old answer.

```tsx
export const bodyQueries = {
  readings: (asked: Sent<typeof readings.list>['query']) =>
    queryOptions({ queryKey: ['readings', 'list', asked], queryFn: () => ask(readings.list, { query: asked }) }),
}

export const diaryMutations = {
  remove: () =>
    mutationOptions({
      meta: { invalidates: QUERY_OUTDATES.diaryEntries },
      mutationFn: ({ id }: Entry) => ask(diaryEntries.remove, { params: { id } }),
    }),
}

const { data } = useSuspenseQuery(bodyQueries.readings(asked))
const { mutate: remove, isPending } = useMutation({
  ...diaryMutations.remove(),
  onSuccess: (_answer, entry) => noticeToasts.show(t('common.deleted'), { about: entry.name }),
})
```

### 5. What waits is grey, in our own parts

**Do:** Put `UiWaiting` around what appears together, and no `if` for loading and no box for an error; leave `fallback` out for rows, or build it from the real parts, as `UiCard`, `UiAnswer` or `UiWaitCard`, with `Skeleton` where text will be and without a height for it. Give a part whose height must not change a waiting state of its own, as `NutrientDayPlate` has, and take `UiLater` for a small thing that moves nothing when it comes. Keep the title of the page, its buttons and a field somebody types into outside. Where the fields have to stand inside, as in a sheet, pass `hasFields`, which draws the content at once; whatever asks there with a day that can change gives it through `useDeferredValue`, as `useFoodLeft` does. What a sheet asks for is asked inside it, or the page behind it turns grey when it opens. Let the parts one sees at once fill in one picture, never wait for what lies below the screen, and keep on the phone what only the engine knows and what moves the page when it comes, as `storageNoteTarget` does.
**Why:** Shapes that were measured, remembered and drawn by the build were 25 files that nobody could follow, for a picture of half a second. `UiWaiting` keeps the old content until the new one is ready, so a field inside it gets its old text back after every key: 64 typed over 70 became 704 and was saved as 400 kg.

```tsx
<UiWaiting fallback={<UiWaitCard height={180} />}>
  <WeightCard />
</UiWaiting>
```

### 6. A tap opens the next page at once

**Do:** Open a page with `UiPageLink`, `openPage` or `goBack` and read the address with `useAppPath` and `useAppQuery`, never with the router of Next, and let long work of the graphics chip go on beside the app.
**Why:** Next lets everything else go before a change of page, so while the map was loading a tap on another tab was answered after up to 4 seconds, and it has no setting for it.

### 7. One part with a setting before two parts

**Do:** When two parts differ in a word, a size or one element, make it one with a prop for the difference, and add what the shared parts lack to `src/frontend/components/ui/` instead of making it in a screen.
**Why:** Of two parts that look alike only one is put right.

### 8. The kit draws every choice, button and swipe

**Do:** Take `UiChoice` for one or several of many, `UiButton` or `UiIconButton` for a button and `UiSwipeRow` for a row that is swiped, and give what is missing as a look, a size or an action that says nothing of the screen; keep a `<button>` in a feature only for a thing of its own, as a pin on the map, a handle or a day of the week, with its look in the `config` of the feature.
**Why:** Four choices drawn by hand and 23 buttons each answered a finger in their own way, and the swiped row knew only how to copy and to delete, so "log this food" was called a copy.

### 9. A look stands on its element

**Do:** Write a look as utilities of Tailwind on the element that has it, with the tokens of `src/frontend/styles/globals.css`: a number is a pixel, and for a text the pixels it has at the usual text size. Give a shared part each other look as a named, whole string in a table `…_LOOKS` of its `config`, joined by `uiLooks`; let it say what stands inside it through a custom property that part reads (`[--icon:1.25rem]`); and show a state through the attribute that tells it to a screen reader, or through a `data-` attribute when there is none.
**Why:** In 22 stylesheets a change for one screen moved another that nobody looked at, and from an element nobody could find the rules that reached it. The check reads classes only where it knows they are, so a string kept elsewhere is never judged.

```tsx
<button aria-checked={isChosen} className="group rounded-card bg-soft px-20 py-14 aria-checked:bg-label">
  <UiIcon name="check" look="picked" />
```

### 10. The logo moves in one way

**Do:** Show `UiMovingMark` wherever somebody waits for work that takes long; the one loop it plays, and the page before the first script too, stands in `data/brand/moving-mark.svg`, begins and ends as the logo at rest and reaches the app with `npm run generate`.
**Why:** Eleven moves were drawn by chance from a script and a shader of their own; the owner wants the app known by one.

### 11. A start loads only what a start or the first tap needs

**Do:** Take with `import()` what only comes with a download, a recording or a page of its own, as `src/frontend/services/recorder/Recorder.ts` does, and a component that comes later with `uiLazy`, never with the `lazy` of React; what stands outside the pages of the app, as the setup, takes no value from `src/frontend/config/ui/ui.ts`. When `npm run check load` or the build refuses, read the way it prints from the page to what grew before touching the limit in `tooling/build/config/firstLoad.ts`.
**Why:** One import in a service of a tab puts the whole library behind it in front of every start; tiles of the map were read by two packages nobody needed before a download. React shows a sheet it loads later up to 300 ms late even when the code is there already, and one value the setup took from the look of the app put 12 kB into the start a second time.

### 12. A list that cannot be read deletes nothing

**Do:** Keep a list on the phone in a `StorageStoredValue`, which drops a damaged entry alone, write down by name what is to be deleted when the person deletes it, delete only what is named there and needed by nothing else, and strike a name off after the deletion has worked.
**Why:** One number missing in the list of the downloaded maps emptied it, and the next start deleted the files of all of them as files nobody knows.

### 13. What is on is turned off on every way out

**Do:** Turn a state on in the same step as the tap, off in a `finally` when something is awaited between, and let whoever reads a state another part sets also ask whether that part is still there; what draws itself again and again asks before each picture whether somebody looks.
**Why:** Two quick taps began the same download twice, a part of the map that was taken away left word that it still drew, and a page that was left went on drawing a picture for every frame.

### 14. What was taken away can be put back

**Do:** Give each worker, request and picture of the graphics chip an end that is not the good one: tell all who wait when it breaks, begin it again with the next wish and not at once, end a request with its signal, and build what the chip holds in a way that can run twice. Let go of the ground of the map the moment the graphics are lost.
**Why:** A phone takes the graphics away whenever another app wants them and a worker dies when memory is short, and the houses then stayed away until the app was started again. The map library gave its dead pictures of the ground to the new map, so that the letters of the labels lay on the ground. Three small pictures in a sheet that a worker drew frame by frame stayed empty too, until they became plain shapes that nothing can take away.
