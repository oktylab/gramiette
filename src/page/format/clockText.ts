const two = (value: number): string => String(value).padStart(2, '0')

// "4:05", and with an hour "1:04:05".
export function clockText(seconds: number): string {
  const all = Math.max(0, Math.floor(seconds))
  const [hours, minutes] = [Math.floor(all / 3600), Math.floor(all / 60) % 60]
  return hours ? `${hours}:${two(minutes)}:${two(all % 60)}` : `${minutes}:${two(all % 60)}`
}
