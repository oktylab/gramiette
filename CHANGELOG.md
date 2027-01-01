# Changelog

## 3.0.1

- This goes over 3.0.0 as an update, and everything you have stays.
- A GPX file you export now holds the whole activity. Every field of GPX the phone can fill is there, for other apps: the
  line as you see it, with times, heights, the satellites of each place and how sure they were. Beside that the file holds
  all the app keeps of the activity, every reading of the satellites, networks, compass and pressure included. Import takes
  that and brings the activity back as it was, your corrections too. A file of another app comes in as before.
- Such a file is larger: an hour can take 10 MB and more. Several activities are packed into one zip.
- A recording keeps your steps: when each one was, and the count of the phone. They are in the GPX and come back with Import,
  they have a chart, and no distance is worked out of them yet. Before the first recording the map asks for location and for
  steps, which Android calls physical activity. Both are needed, except on a phone without a sensor for steps.
- The sheet under the map goes down again when you delete the last activity of a list that was pulled up.
- The sheet under the map moves with the log panel when you drag that, and what is in it stays visible.
- Who stays in one place while the satellites get better has one stop, where the whole wait was marked as a guess before. A
  recording says "Walking" once you have really left, not when the signal shakes.
- The map looks the same before you start, while you record and afterwards: around you is one circle for GPS and one for the
  network, each as large as the phone says it may be off. Purple is only on a stretch the app had to guess.
- The technical view has a chart of your steps. Its number is what the counter of your phone says. In each bar the steps
  the phone told one by one are strong, and those the counter added afterwards light. While you record, it shows a chart
  for every sensor your phone has from the first second, grey until the sensor says something. Its charts no longer jump
  while a recording grows, and the seconds since a sensor was last heard stand on the right.
- Every page ends at the same height over the bar, and closer to it.
- A point you drag while you edit a route stays where you let it go, and no longer jumps back for a moment. Done is the
  button at the bottom of the card.
- The sheet of Activity goes up as far as there is something in it, and no further.
- When you open the technical view or edit a route, the sheet of Activity goes to its new height in one movement. It shrank
  first and grew again before.
- While an activity is played again, the grey line of what is still ahead begins at your dot and joins the finished line. It
  began some metres behind the dot before.
- While you record, your dot stays closer to where GPS says you are. Many phones feel less speed than you have, and the dot
  fell behind by that much. An activity you already have keeps its line, unless you edit it.
- When you delete an activity from the list under the map, the sheet no longer flickers.
- One activity can be exported from its own page, under Edit route.
- An activity that is imported from a file of Gramiette shows the logo of Gramiette, as those of other apps show theirs.
- Logs are compressed on the phone, so 200 MB hold many times more of them. Every 5 MB become one compressed piece, and when
  the room is full the oldest piece goes, no longer half of everything. On the timeline what is compressed is blue.
- Exported logs are one compressed file, `.jsonl.gz`, in place of a text file.

## 3.0.0

**What breaks**

- This is a new app for Android, with an id of its own (`io.github.oktylab.gramiette`). It is installed beside the
  Gramiette you have, does not update it, and starts empty. Both have the same name and icon; the new one begins with the
  setup.
- Nothing of 2.0.2 or before is taken over: not the diary, your foods and recipes, weights, goals, settings, photos or
  downloaded maps. Backups and JSON exports of those versions are refused, with a message that says so.
- Your activities can come along. In the old app export them as GPX, under You, Backup and data, and import the files in
  the new one, under You, Data. Line, times and heights come over. How sure each place was is not in those files, and
  neither are your corrections: the line comes as you left it.
- Weights and body fat of the last 30 days can come from Health Connect, if a scale writes them there.
- The old app stays as it is, and goes on with its reminders, its automatic backups and Health Connect until you switch them
  off or uninstall it. With both apps writing to Health Connect a day would be there twice. Uninstalling the old one deletes
  its diary for good, so make a last backup or export first; only the old version can open it again.
- Backup and the automatic backup are gone. An export of everything, under You, Data, is the one copy of your data, and nothing
  makes it by itself any more, so make one now and then. Restore opens it again.
- The JSON export has a new form, version 4, so a program that reads the old one has to be changed. With recorded routes in
  it, it is packed, as a `.json.gz`. The CSV files have the columns they had. The new app reads only exports of its own.

**Food**

- The pictures of foods and things are new, from Google's Noto Emoji, and each of them can move. The one you choose, open or
  log does so once: in the setup, among the drinks, for the tags of a day, on the page of a food. Nothing moves with less
  motion on.
- A drink, its amount and the button that logs it are one sheet. Scan stands at its top, and sparkling water, diet soda, energy
  drinks and spirits have pictures of their own.
- Quick entry stands beside Drink and Weight, and a new food or recipe has a button over your list, so that the lists hold
  only foods.
- A recipe is a food like any other: it has a star, the search of foods finds it, and it stands among what you ate last.
- Taking back the deletion of a food in the diary puts it where it stood, not at the end of the meal.

**Activity**

- The technical view is new. A button on the card of a way opens all its charts on one sheet: route, speed, height, satellites,
  networks, compass and the pressure of the air. Move a finger along them and the map shows that moment. Those of GPS, networks
  and compass show only what the phone said. What is still to come is drawn dimmed.
- Play a way again there, up to 20 times the pace: the charts and the map move together and take your finger.
- The card of a way shows the bars of the route and the numbers, the same while you record and afterwards. Discard is a trash
  icon.
- An old activity no longer turns on GPS and the compass.
- The line is worked out anew. It follows a street where you walked on it, leaves it where you did, and stands still when you
  do. "GPS points" on the map shows what the phone reported.
- Every reading counts for the line, each at its own moment: satellites, networks, the speed and direction satellites feel, the
  compass and the pressure of the air. None is left out, and each weighs as much as it can be trusted.
- The height comes from the pressure of the air, the satellites and the downloaded map together, whichever of them there
  are. Climb is closer to the truth, most of all on a phone without a sensor for pressure.
- The map can turn with you, or keep north up.
- A GPX file you export holds every place as the phone reported it, with accuracy, speed, pressure, direction and the ground,
  as long as you did not correct the way.
- A recorded route keeps every reading of the satellites, the networks, the compass and the pressure of the air as the phone
  gave it, and the export has them under Android's own names. An hour takes about 2 MB, more where many satellites are heard.
- The app writes down what it does, on the phone only. Under You, Data, Logs, you see how much it takes,
  choose from when to when, to the minute, and export or delete that part, and under You, Developer, a panel shows it as it happens.
- The cards of a download show what comes with it, as drawings: streets, houses and hills of real places, other ones at every
  other tile.
- On a stretch where the satellites are rough, the pace is that of the metres that are known.
- A recording runs from the tap on Start or Resume. Every place the phone reports is drawn at once, those of masts and
  wireless networks too, and while they are rough the way is an estimate that says how far off it may be.
- The area where a route is unsure stays when you leave 3D, houses and shadows come back after you were in the camera or a
  game, and one damaged entry in the list of maps no longer deletes all of them. The same place tapped twice is loaded
  once, and a map you take back after deleting it is whole.

**The rest**

- Export stays in its sheet: it shows the file being made, then its name and size, and you share it or save it where you want.
  Activities are picked from a list, and the diary, weight, measurements and day notes by dragging the two ends of a timeline.
- Times are set to the minute everywhere, no longer in steps of five.
- In the setup a tap chooses and "Continue" goes on, so you see what you chose and can change your mind.
- The logo moves in one way wherever the app starts or works, in place of eleven that took turns by chance.
- Going through the setup again no longer writes your old weight down as the weight of today.
- The body fat you measured is shown also while your weight is missing.
- A day that looks unfinished is left out of what you eat a day in the check-in too, as it was on Progress already.
- The title of the window follows every page, not only the tabs.
- A colour that could not be saved goes back to the one you had.

**For whoever builds it**

- Node 22.15 or newer is needed, before it was 20.9. The commands are new and stand in `AGENTS.md`, the documents of the root
  moved out of `docs/`, and the code has other folders: front end, back end and what both agree on.

## 2.0.2

- Every tap on the bar, on a link or on Back shows the next page at once, also while the map is loading. The map stays ready
  for some minutes after you leave it, and stands still while you are elsewhere.
- The map is made ready before you open it: Activity shows it at once, and its panel stands still from the first moment.
- Pull the card on Activity down and the map has nearly the whole screen: before a walk, during it, and on one that is over.
- While a screen reads its data, its cards stand there in grey, in their place and size, and the real ones fade in. No page
  is empty for a moment any more, and nothing jumps. The title and the buttons of a page are there at once.
- The map shows what is on your phone: that is clear, the rest is dimmed, and a place you chose is dimmed less. When a map
  has come, it becomes clear by itself.
- A pin in the middle of the map stands on the place you would download, and the land that would come is lit. Move the map and
  it means what lies under it, or touch the land anywhere to go there. You see how much would come before you download it. While its card
  is open you can look around: the card stays with the place it is about, and the pin goes with the map.
- Stopping a download before anything has come leaves nothing behind, and a phone without room for a map says so.
- An activity from another app or another phone whose map is not on your phone offers the map: tap the pin on its page. The
  map then comes close to the route by itself.
- The pause from a diet is gone, with its page and its questions. One that still runs ends with the update, and your target
  of before counts again.
- A check-in no longer asks for a small change of your target while your weight moves as planned.

## 2.0.1

- Editing a route is new, and is one screen with nearly all of it map. Your route is a thin bar of its time. Tap a part,
  then say what it was: on foot, standing, or remove it. Pull its ends to make it longer or shorter. On the map, drag a dot
  to move the line, tap a plus to add a dot, and tap a dot to take it away. Each change is there at once, and Undo takes it
  back. Routes you corrected before stay as they are.
- The time of a route can be put right too. Tap when a part began or ended and choose another time: the rest of the route
  moves with it. A plus at each end of the bar adds a part that was never recorded, because you started late or stopped too
  early. You then draw it on the map. Pace, calories, start, end and day follow.
- An activity is on foot or by bike, and nothing else. The app still tells which by itself, and you can change it. Walks and
  runs you have are now on foot. The title still calls it a walk, a run or a ride, by its pace.
- What an activity burns is worked out anew, for every 100 m by their own speed and slope, with equations from newer
  studies. A route with walking and running in it is right in both. Old routes show the new number too: slow walks and runs
  change by a few percent, fast walks and routes with both by up to a quarter more, rides on the flat by about a tenth
  less, and hilly rides that were taken for a run by about half less. The days behind you, their targets and what you wrote
  down do not change.
- Your line lies over everything on the map, so no house or hill hides where you went. Nothing on the map is see-through any
  more, and its settings are gone.
- Fine tuning of the map is new: four subjects, a ruler beside each name, and colours to choose from instead of numbers.
  While you move a ruler it grows, and all the rest of the sheet gets smaller and lets the map through a little.
- The page of a route is only for looking. A tap on the map no longer starts to edit it, and the pencil and the bin are off
  the map: kind, edit and delete stand at the end of the card.
- Under the numbers of a route is one graph with three views: route, speed and height. The line on the map takes the same
  colours, and your finger on the graph shows the place on the map.
- A route too short for a pace shows none, not 0:00.
- Every number of an activity stands under its name, in the same columns: distance, time, burned, pace and climb.
- The page of Activity shows your last one under the week.
- The scale of the line is there for the route, the speed and the height, and moves with the card.
- A very short route is shown from nearer.
- While the app starts, its logo moves: it whips round, swings, somersaults, drips, and more. There are eleven of them, and
  chance picks one each time. The bar is gone.
- Backing up says how far it is from the moment you tap, and the app goes on working meanwhile. Restoring says it too.
- Import, in Backup and data: activities out of a FitoTrack file, or routes as GPX. All that is in the file is shown like the
  activities of a day, to take one, some or all of them, and it can be taken back. Each shows the sign of the app it came
  from. Export has the activities too, each route as a GPX file.
- A row of an activity is pushed aside from edge to edge, as every other row.
- The page of the calendar is gone: Today has the same ring for every day, and its week line and a swipe go from one day to
  the next. Beside the date is one button for what you want to say about the day. Sharing a day as text is gone.
- The sheet about a day begins with what was unusual, as tiles with a picture each, and shows how the app takes the day
  until you say otherwise: food whose calories are known is all you ate.
- A number that you move with the ruler or a button rolls to the next one, each figure on its own wheel, and keeps its width
  while it does.
- The names of who made the map stand on one line with the scale, and go after some seconds. They are always under
  Licences.
- A change of the target no longer names the same pace twice as its reason.

## 2.0.0

**Gramiette** has its name from this version on, with a new icon and a new design.

**The look**

- One card on Today says how the day stands: a ring with a room for protein, carbs and fat, which fill as you eat, and the
  calories in the middle. It has the same height on every day.
- The same ring shows your average day under Progress and every day of the calendar.
- One colour runs through the app, yellow like the icon at first. Under Appearance you swipe to another one.
- The bar floats and shows pictures alone. Sheets, calendars, times and numbers are the app's own: a ruler under the finger
  in the place of grids of buttons.
- Backup and data is one list: back up, how often, restore, then what is yours.
- A page stands still once it is open. Some moved a moment later.
- The first questions come one at a time, with a usual answer to start from.

**Food**

- A long press takes a food from one meal to another.
- The hours of your meals are one day you pull with a finger, and their order changes the same way.
- A food, a recipe and a meal can have a picture of its own from a set of icons.
- New screens to scan a product, to make a recipe and to write a food down.

**Activity**

- One tap records a walk, a run or a ride. Which of them it was, the app tells from your speed.
- On the other pages, a line above the bar says what is recorded in this moment: walking, standing still, estimating or no
  signal.
- The line on the map says how sure it is. What was estimated is dotted and lies in the area it may have been in, and a stop
  is a dot with its minutes. It runs from one colour to another, so you see where it began, and shows your speed or the
  height instead when you want.
- A saved walk keeps all of that, and you can correct it: say that a stop was walking, leave a part out, make it a straight
  line, or move a point. Each correction can be taken back, and distance and time follow.
- Houses and hills in front of your line turn to glass, so you see where it goes behind them.
- A tap on a map in the list of downloaded maps shows it on the map.
- A recording you do not want is discarded with one tap once it is paused, and Undo brings it back.
- The gym, push-ups, rounds, lengths and the treadmill are gone, and so is their page. What you recorded of them is not
  shown any more, but stays in your backups.

## 1.1.1

Maps are downloaded once and then work without a connection.

- The map of a place is downloaded once and is then there without a connection: streets, houses and hills. A pin floats over
  a place that is not on the phone yet, and shows its name, how large it is and how far the download is.
- A download goes on behind other apps, with its progress in a notification.
- Backup and data, Maps, lists every downloaded map with its size, and deletes it.
- Nothing of the map is loaded while you walk any more. A route starts where its map is on the phone.
- When the location of the phone is off, the button in the middle, or a start with a route, asks for it. Until a new place is
  found, the old one stays and blinks.
- The map stays in view while it changes its colours or gets a new part.

## 1.1.0

Gramiette records what you do, with your route on a map, and everything is logged from one plus.

**Activity**

- A new tab records walks, runs, rides and hikes with their route, the gym with its sets, push-ups and the like, rounds,
  lengths in a pool, and a treadmill. One tap starts it, and it goes on with the screen off.
- While it goes on, a pill above the bar shows its time on every other page, and one tap brings you back to it.
- The route lies on a map of OpenStreetMap in Gramiette's own ink, with houses and hills, light by day and dark by night. Two
  fingers turn and lean it, and 3D, names and colours are yours to choose. A place you saw once is there without a
  connection.
- A dot shows where you are and which way you face. While the signal is still finding you, it is faint and nothing counts
  yet. Height and speed grow as graphs while you walk.
- Standing still at a light adds next to nothing, and a drive that was recorded by mistake does not count as a walk.
- Afterwards one page shows the map, the numbers, how it compares with last time, and each kilometre. A finger along a graph
  reads it.
- In a list, a route is drawn small, with the sign of the activity on its corner. All others show their sign.
- Trends and records of each kind stand beside the list: time, distance, climb and speed week by week, what you lifted, and
  your best of each, one tap away from the day it was.
- In the gym, today's exercises are in the panel under the weight, with what you lifted last time.
- What you did not record can be added by hand, on any day, a gym session with any exercise too. The day, the time and the
  name can be changed afterwards. Swiped aside, an activity is gone, and one tap brings it back.
- Your food for the day stays the same: the burn learned from your diary has what you did in it. After four weeks, what you
  recorded takes the place of the trainings a week you had typed.
- Spoken kilometres, a screen that stays on, and fast and slow parts are under You, Recording, and are off at first.

**Today**

- The bar at the bottom is one floating pill of pictures, with the plus in the middle.
- The plus logs everything: food first, and one tap further a drink, your weight or an activity. It opens a sheet over the
  page you are on. Once something is added you are back on Today, on the day it went to.
- The days are one line that a finger rolls, under the calories. Whole days lie side by side as pages, and a finger on any
  card pulls the day along.
- Your weight and what you did stand on Today, each with a plus of its own.
- What has no value yet says 0, or is not there. No dash stands for it any more.
- The message with Undo lies right over the bar, and can be thrown off the screen.
- A sheet that opens on another one stands out from it: what is behind steps back.

**Progress**

- The check-in is a sheet: what you ate and what you burned as two bars, your target under them, and the answer in one tap.
  It opens from Progress and from Today.
- One choice of days counts for every page of Progress, each nutrient and its average too.
- The weight says how far it went, over how long, and when the goal is reached.
- What is low names two foods that help, from your own food first. Until there are enough full days, one bar says how many
  are left.
- Drinks and measurements show what you logged, and nothing that is empty.

**You and your foods**

- You is three cards: what is yours, how the app behaves, and what there is to read.
- The math ends at the number you are asked to eat now, with what is held back for later as a step of its own.
- My plan is three cards: the goal with its pace, every day, and the rest for who wants more.
- A meal has its name, its hours and its reminder in one sheet.
- Your foods and recipes stand in Add, beside the recent ones. The page to tidy them up, once the Library tab, is under You.

**Gone**

- "Edit this screen": the cards of Today have one order. Showing the calories is a switch under You, General.
- "Fits what is left" and "Same as yesterday", choosing several foods at once, and food for days that have not come yet.

**Fixed**

- When something is refused, Gramiette says why. Often it had only said that something went wrong.
- A file with a recipe that makes no portions is refused. Taking it in had left the list of recipes unable to open.
- After the clock of the phone was set back, the diary could in very rare cases refuse to open until the next start.

Your diary moves over by itself, and export files of 1.0.0 and 1.0.1 can still be read.

## 1.0.1

Fewer screens, fewer settings, and every number open to a look.

**Library and recipes**

- The library shows your recipes, then your foods. New food and New recipe are one tap each, and deleted foods wait at
  the end.
- A saved meal is a recipe now. A switch in the recipe says whether it is logged as one line or food by food.
- The form of a recipe starts with its name, portions and foods. A deleted recipe can always be taken back.

**Progress**

- Less on the page: a card stands there once it can say something, and what a number means is behind its (i).
- One list holds every weigh-in, and the plus beside it logs a new one. The goal weight is changed in My plan.
- One choice of days for all charts: the last days, this goal, everything, or dates of your own.
- The weight chart looks ahead to where the way you eat now leads, with the day you reach your goal.

**My plan and the maths**

- One page holds the goal, the pace, the numbers of the day and the check-in. A number is worked out until you type your
  own. The calories can differ by weekday.
- Another page shows the whole sum: each step with its formula, its studies and what can be changed in it.

**Everywhere**

- Every field looks and works the same, with the unit in it.
- Menus that only sorted lists or switched parts of a chart are gone. Foods of this meal come first when you add.
- Reminders are for meals, weighing and water.
- Back returns to where a page was scrolled, also when it was opened from Progress.
- With the keyboard open, Save stands right above it, and the field you type in stays in sight.

**Gone**

- Supplements, with what was logged of them. Gramiette counts food and drinks.
- Shares per meal, ready-made ways of eating, training days and days to swap, and seven settings behind the formulas,
  which keep their usual values.
- Reminders for logging and protein, the weekly summary, and quiet hours. What quiet hours silenced stays silent.

Your diary moves over by itself, and export files of 1.0.0 can still be read.

## 1.0.0

The first version of Gramiette, a nutrition diary for one person on one Android phone, in English and French.

- Log food by search, by barcode, from your own foods and recipes, or as a number.
- Seven national food tables are on the phone. Packaged foods come from Open Food Facts.
- Calories, protein, carbs, fat, fibre, vitamins and minerals, held against published reference values.
- Pick a goal weight and a pace: Gramiette shows the calories and the date.
- What you burn is learned from your own log and your own weight. A check-in proposes new calories, and you decide.
- Every food has an icon of its kind, and one of your own can have a photo. A flag shows where a product is sold.
- Weight, body measurements, drinks and supplements, with reminders for each day.
- Meals, targets, the screens and the formulas behind the numbers are yours to change.
- A wiki inside the app, with a source for each claim.
- Everything stays on the phone: no account, no ads, no tracking. Backup, restore and export are files of your own.
