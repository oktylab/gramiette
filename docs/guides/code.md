# Code

## Rules

### 1. Copy the example, in layer order

**Do:** Build a feature as schema (`src/shared/schemas/body/readings.ts`), shape (`src/backend/schemas/body/readingData.ts`), table (`src/backend/database/tables/records.ts`), repository (`src/backend/repositories/profile/RecordRepository.ts`), service (`src/backend/services/body/ReadingService.ts`), route (`src/backend/entrypoints/api/routes/body/readings.ts`), then its screens (`src/frontend/features/progress/`), each in the shape of the file named here.
**Why:** Each layer uses the one before it, so every step runs and can be tested as it lands, and an example shows a whole layout at once where a list of rules is half read.

### 2. Calls go one way

**Do:** Let a screen reach the engine only through an endpoint, a route take its input apart and call one service, a service decide and store, a repository only ask, and a calculation be given everything; pass what a lower layer needs from above in as an argument.
**Why:** What is decided in a route or hidden in a query is missing for the next caller of the service, a formula in a service can only be tested through a database, and a call back up is a circle, which is why something breaks in a place nobody touched.

### 3. A calculation is given everything

**Do:** Pass a function of `src/shared/calculations/` or `src/backend/utils/` the day, the person's facts and the numbers, let it take and give kept shapes or its own and never the type of an answer, and give `null` for what cannot be said.
**Why:** The engine, a screen and a test call the same function; one that took the type of an answer changed whenever a screen wanted another field, and a zero for "not known" goes into the next average as if somebody had measured it.

### 4. The owner comes first in a name

**Do:** Begin a file of the front end, and what it exports, with its owner, the feature, family or system it belongs to, and add a new owner to `tooling/eslint/config/owners.ts` before its first file; in the back end and in shared the layer stands last instead (`ReadingService`).
**Why:** One search for a word then finds a feature with its parts, its hooks and its classes, and two features never have two things of one name.

### 5. A name says what comes back

**Do:** Call a file and a function after what they give, never after how they are called (`wayOf`) and never `utils`, `helpers`, `logic` or `common`; when two things would share a name, use the one that is there if the subject is the same, else say in both what is different.
**Why:** A name every folder could have takes everything in, one that ends in a small word has to be opened to be understood, and with two functions of one name an import from the wrong place compiles and answers something else.

### 6. Where a value stands

**Do:** Write a value where it is used when the place names it already (a property, a prop, a default, an argument of `max`); put it into the `config` of its nearest owner when a reader would ask why it is this number, when one reason uses it twice or when somebody may tune it, one object for each subject with the unit in the name (`PRODUCT_SEARCH.kept.ms`), which `as const` or the type `Fixed` of `src/shared/core/fixed.ts` keeps from being changed; and a closed list that is stored, sent or chosen from into `src/shared/enums/`.
**Why:** Seventeen hundred values stood at the tops of files, a thousand of them read by one line, and the next file wrote the same number again under another name.

### 7. The same number is not the same value

**Do:** Write a number twice when two places only happen to agree, and make it one value when changing it in one place would be a mistake in the other, as the limit a schema, a table and a service all hold.
**Why:** Two tables of food cut a label after 80 letters each for a reason of its own, and one constant would tie them together; the limits 20 and 400 stood in a schema and again in its service.

### 8. A setting is one entry of a table

**Do:** Add a setting to the file of its subject in `src/shared/config/settings/` with its default and its limits, and read it from `user.settings`, which always has every one.
**Why:** Only what a person changed is stored, so a better default reaches everybody else, and a default repeated in a screen would show one time and remind at another.

### 9. No comments

**Do:** Give a thing a name that says what it is, prefer the longer way that reads from top to bottom, and write a reason, a unit or a source into the guide of its folder.
**Why:** Three of four comments here repeated the code, so nobody read the fourth, and the owner reads the code once, like a pull request.

### 10. Extend what nearly fits

**Do:** Search for a thing by what it does before writing it, extend the one that nearly fits, and replace a second copy by the first in the same change.
**Why:** The energy left today was worked out in three places, and a fault put right in one of three copies stays in the other two.

### 11. A change of shape changes nothing else

**Do:** When moving or renaming, keep codes, fields, texts and the order of a sum as they were, compare old and new on real input, and give a fault you find a change of its own with a test.
**Why:** Two sums of the same numbers in another order differed in their last digit, and among a hundred changed files nobody sees which one did it.

### 12. Nothing about a person leaves the phone

**Do:** Use the network only for a lookup the person makes, words typed into the food search included, for the map and for the pictures of products; send the thing looked up and the name of the app, never who asks, and write a new request into `PRIVACY.md` in the same edit.
**Why:** That promise is why there is no account, and it has to hold in every feature, not in most.

### 13. A key without a value is left out

**Do:** Leave the key out of the object where there is no value, write `null` where "nothing" is itself the answer, and give an optional field `| undefined` only when it hands on what another optional prop, argument or field gave.
**Why:** A spread takes over a key that says undefined: a target without water wiped out the water that had just been worked out for the plan.

### 14. A folder is a group somebody looks for

**Do:** In the front end, give a subject a folder with its second file and let a single file stand beside the folders (`src/frontend/config/phone.ts`), with its owner as the first word of its name; the folders of a feature (`config`, `screens` and the others) and the subjects of the back end stay, even around one file. A config about the app or the phone and about no subject (its version, its units, its database) stands in `src/backend/config/system/` or `src/shared/config/system/`. The name of a folder is true of everything in it and a file is named by what it is or shows, without a mark for the exceptions: `data/emoji/` holds the apple and the bed, and `UiEmoji` lists both.
**Why:** Twenty-four folders of the front end held one file each and only added a step, while those that stay are the same everywhere, so they are found without looking. The pictures stood in a folder named after foods, and the twelve that are no food began with an underscore that the code had to put back in front; three of them were copies of others.

### 15. A feature says nothing about logs

**Do:** Ask through the API, call the phone through `callNative` and `listenNative`, and keep a told value in `EventTold`, as each of these doors writes its own line. Whoever starts a log hands it its network with `logNetwork`.
**Why:** A feature that is added later is in the logs without anybody thinking of it, and no feature holds lines that only the logs need.
