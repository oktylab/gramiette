# 0034. One logger stands at the doors

**Date:** 2027-01-01

**Status:** Accepted

## Decision

The app has one logger. It stands at the doors everything passes, requests, calls to the phone, sensors, services, touches, screens and failures, and each line goes to one place on the phone at once. Nothing is grouped, thinned or held back by a timer. One id follows a tap to the database and back, and a request carries it in a header, so that a back end on a server can take it up. A panel shows the lines as they come, one for each event, and a chosen time of them can be exported as one file or deleted.

## Why

Something that went wrong on a phone could only be guessed at from a picture, as nobody had seen what the sensors, the services and the database said in that second. Lines written by each feature would be forgotten by the next one and would fill the code with what is not its business. What is given up: an hour of walking writes about 18 MB, so every 5 MB become one compressed piece, the phone keeps 200 MB of them and lets the oldest piece go, and what Java catches and drops by itself is not in the logs.
