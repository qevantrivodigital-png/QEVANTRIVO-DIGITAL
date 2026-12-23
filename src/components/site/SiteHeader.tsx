import { getPublicData } from '@/lib/public-data';
import { getTeamCards } from '@/lib/team-data';
import { Navbar } from './Navbar';
import { safeMenu } from '@/lib/cms';
import { hiddenLinks } from '@/lib/features';

/** The one shared website header. The landing page renders <Navbar> directly with the same data; every other public page uses this wrapper. */
export async function SiteHeader() {
  const [pub, team, header, mobile, hidden] = await Promise.all([getPublicData(), getTeamCards().catch(() => []), safeMenu('header'), safeMenu('mobile'), hiddenLinks()]);
  return <Navbar services={pub.services} hasTeam={team.length > 0} cms={header} cmsMobile={mobile} hidden={hidden} />;
}
