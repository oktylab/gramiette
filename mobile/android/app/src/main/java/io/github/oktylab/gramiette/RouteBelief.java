package io.github.oktylab.gramiette;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteBelief {
    private static final int SIZE = 3;
    private static final double TINY = 1e-9;

    final double[] state;
    private final double[][] doubt;
    private final double[][] moved;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RouteBelief(double[] state, double[][] doubt, double[][] moved) {
        this.state = state;
        this.doubt = doubt;
        this.moved = moved;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static RouteBelief begun(double place, double placeOff, double paceOff, double drift) {
        double[][] doubt = { { placeOff * placeOff, 0, 0 }, { 0, paceOff * paceOff, 0 }, { 0, 0, drift * drift } };
        return new RouteBelief(new double[] { place, 0, 0 }, doubt, null);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteBelief later(double seconds, RouteRules rules, double drift) {
        double stays = Math.exp(-seconds / rules.driftFor);
        double[][] by = { { 1, seconds, 0 }, { 0, 1, 0 }, { 0, 0, stays } };
        double[][] half = new double[SIZE][SIZE];
        double[][] next = new double[SIZE][SIZE];
        for (int i = 0; i < SIZE; i++) for (int j = 0; j < SIZE; j++) for (int k = 0; k < SIZE; k++) half[i][j] += by[i][k] * doubt[k][j];
        for (int i = 0; i < SIZE; i++) for (int j = 0; j < SIZE; j++) for (int k = 0; k < SIZE; k++) next[i][j] += half[i][k] * by[j][k];
        double turns = rules.turn * rules.turn;
        next[0][0] += (turns * seconds * seconds * seconds) / 3;
        next[0][1] += (turns * seconds * seconds) / 2;
        next[1][0] += (turns * seconds * seconds) / 2;
        next[1][1] += turns * seconds;
        next[2][2] += drift * drift * (1 - stays * stays);
        return new RouteBelief(times(by, state), next, by);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteBelief told(double[] weights, double value, double spread, double odd) {
        double[] gain = times(doubt, weights);
        double own = spread * spread;
        double off = value;
        for (int i = 0; i < SIZE; i++) {
            own += weights[i] * gain[i];
            off -= weights[i] * state[i];
        }
        double total = Math.max(own, Math.pow(off / odd, 2));
        double[] next = new double[SIZE];
        double[][] less = new double[SIZE][SIZE];
        for (int i = 0; i < SIZE; i++) {
            next[i] = state[i] + (gain[i] * off) / total;
            for (int k = 0; k < SIZE; k++) less[i][k] = doubt[i][k] - (gain[i] * gain[k]) / total;
        }
        return new RouteBelief(next, less, moved);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double[] lookedBack(RouteBelief expected, double[] later) {
        double[] surprise = new double[SIZE];
        for (int i = 0; i < SIZE; i++) surprise[i] = later[i] - expected.state[i];
        double[] solved = expected.solve(surprise);
        double[] turned = new double[SIZE];
        for (int i = 0; i < SIZE; i++) for (int k = 0; k < SIZE; k++) turned[i] += expected.moved[k][i] * solved[k];
        double[] by = times(doubt, turned);
        for (int i = 0; i < SIZE; i++) by[i] += state[i];
        return by;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double[] solve(double[] wanted) {
        double[][] lower = new double[SIZE][SIZE];
        for (int i = 0; i < SIZE; i++) {
            for (int j = 0; j <= i; j++) {
                double rest = doubt[i][j];
                for (int k = 0; k < j; k++) rest -= lower[i][k] * lower[j][k];
                lower[i][j] = i == j ? Math.sqrt(Math.max(rest, TINY)) : rest / lower[j][j];
            }
        }
        double[] made = wanted.clone();
        for (int i = 0; i < SIZE; i++) {
            for (int k = 0; k < i; k++) made[i] -= lower[i][k] * made[k];
            made[i] /= lower[i][i];
        }
        for (int i = SIZE - 1; i >= 0; i--) {
            for (int k = i + 1; k < SIZE; k++) made[i] -= lower[k][i] * made[k];
            made[i] /= lower[i][i];
        }
        return made;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static double[] times(double[][] matrix, double[] vector) {
        double[] made = new double[SIZE];
        for (int i = 0; i < SIZE; i++) for (int k = 0; k < SIZE; k++) made[i] += matrix[i][k] * vector[k];
        return made;
    }
}
