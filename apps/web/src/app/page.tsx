import { FirstRun } from '@/first-run/first-run';

// First run: splash, language, name and age, then the week plan (/plan). The household setup is still at /onboarding.
export default function Home() {
  return <FirstRun />;
}
