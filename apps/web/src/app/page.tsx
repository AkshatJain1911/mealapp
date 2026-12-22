import { redirect } from 'next/navigation';

// Until the week screen exists, onboarding is the front door.
export default function Home() {
  redirect('/onboarding');
}
