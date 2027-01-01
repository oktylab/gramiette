# 0033. A recording is what Android gave

**Date:** 2027-01-01

**Status:** Accepted

## Decision

A recorded way is saved in two parts. The recording is one list for each source, satellites, networks, compass, pressure of the air, each step, the count of steps and the lines of the receiver, and each reading in it has every field Android gives, under Android's own name. Its clock says when it was started, paused and ended. The result is what was worked out of it: the line, the distance and the climb. What the person corrected stands beside them. Nothing of the map is saved with a walk. Another sensor is another list.

## Why

Before, each place was a line of our own with ten fields, the pressure and the direction of that moment pressed into it, and whatever else the phone had said was gone. Better equations could not have used it, and nobody could read the file without our code. Every walk also carried its own copy of the streets and the heights of the map, a second truth that got old. What is given up: a recording takes about 2 MB an hour, up to 9 where many satellites are heard, and a walk that is edited or played again after its map was deleted has no streets and no heights of the map until the map is there again.
