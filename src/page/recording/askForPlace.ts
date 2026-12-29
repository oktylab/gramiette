import { recorder } from './Recorder'

// The phone asks by itself, for the permission and to switch location on.
export async function askForPlace(): Promise<void> {
  const { places } = recorder
  const allowed = await places.allowed()
  if (allowed === 'yes' || (allowed === 'unasked' && (await places.ask()))) await places.turnOn()
}
