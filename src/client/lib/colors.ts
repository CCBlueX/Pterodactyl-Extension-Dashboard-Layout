export type Color = 'grey' | 'primary' | 'green' | 'orange' | 'red' | 'cyan' | 'yellow' | 'contrast';

interface Tone {
    label: string;
    /** The icon colour. */
    text: string;
    /** The bar beside the category's rows. */
    bar: string;
}

// Theme tokens only, so every panel theme recolours the categories.
export const COLORS: Record<Color, Tone> = {
    grey: { label: 'Grey', text: 'dl:text-muted-foreground', bar: 'dl:bg-muted-foreground' },
    primary: { label: 'Blue', text: 'dl:text-primary', bar: 'dl:bg-primary' },
    green: { label: 'Green', text: 'dl:text-success', bar: 'dl:bg-success' },
    orange: { label: 'Orange', text: 'dl:text-caution', bar: 'dl:bg-caution' },
    red: { label: 'Red', text: 'dl:text-destructive', bar: 'dl:bg-destructive' },
    cyan: { label: 'Cyan', text: 'dl:text-chart-1', bar: 'dl:bg-chart-1' },
    yellow: { label: 'Yellow', text: 'dl:text-warning', bar: 'dl:bg-warning' },
    contrast: { label: 'Contrast', text: 'dl:text-foreground', bar: 'dl:bg-foreground' },
};

export const COLOR_OPTIONS = (Object.keys(COLORS) as Color[]).map((value) => ({ value, label: COLORS[value].label }));

export const tone = (color: string): Tone => COLORS[color as Color] ?? COLORS.grey;
