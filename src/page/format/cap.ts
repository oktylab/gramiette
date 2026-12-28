// A line starts with a capital, also where the language writes its dates small ("sam. 19 déc.").
export const cap = (text: string): string => text.charAt(0).toLocaleUpperCase() + text.slice(1)
