import { useState, useEffect } from 'react';
import { useAuthContext } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogOut, ChevronDown, Users, Link, Plus, UserPlus, Bell, BellOff, UserPen, Loader2, Trash2, Image, Award, Check, Calculator, Shield, ChevronRight, LayoutGrid, Spade, Compass } from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useOneOffGame } from '@/contexts/OneOffGameContext';
import { useTour } from '@/contexts/TourContext';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import { HOMEGAME_ICONS, getIconSrc } from '@/lib/homegameIcons';
import { BADGE_DEFINITIONS } from '@/lib/badges';
import { getStaticBadgeImage } from '@/assets/badges/static_badges';
import { getHeaterImage } from '@/assets/badges/heater';
import { getColdImage } from '@/assets/badges/cold';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { HomegameDialog } from './HomegameDialog';
import { DeleteAccountSection } from './DeleteAccountSection';
import { readPendingCode, clearPendingCode } from '@/lib/inviteLink';
import { GoldLight } from '@/components/gold/GoldStage';

export function Header() {
  const { homegame, homegames, profile, isOwner, signOut, selectHomegame, updateProfile, updateHomegame, deleteHomegame } = useAuthContext();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState<'create' | 'join'>('create');
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ display_name: '', username: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconLoading, setIconLoading] = useState(false);
  const [badgesDialogOpen, setBadgesDialogOpen] = useState(false);
  const [clubOpen, setClubOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const { isSubscribed, isSupported, subscribe, unsubscribe } = usePushNotifications();
  // Notifications are about a homegame's sessions: nothing to enable without one
  // (a leftover subscription can still be turned off).
  const showNotificationsRow = isSupported && (!!homegame || isSubscribed);
  const { game: oneOff } = useOneOffGame();
  const { openTour, returnFocusRef } = useTour();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  /** Close the Club sheet, then run the action (lets the sheet animate out first). */
  const fromClub = (fn: () => void) => () => {
    setClubOpen(false);
    fn();
  };

  const handleToggleNotifications = async () => {
    if (isSubscribed) {
      const ok = await unsubscribe();
      if (ok) toast({ title: 'Notifications disabled' });
    } else {
      const ok = await subscribe();
      if (ok) {
        toast({ title: 'Notifications enabled', description: 'You\'ll be notified when sessions are logged.' });
      } else {
        toast({ title: 'Could not enable notifications', description: 'Please allow notifications in your browser settings.', variant: 'destructive' });
      }
    }
  };

  const openProfileDialog = () => {
    setProfileForm({
      display_name: profile?.display_name || '',
      username: profile?.username || '',
    });
    setProfileDialogOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.username.trim()) {
      toast({ title: 'Username is required', variant: 'destructive' });
      return;
    }
    setProfileLoading(true);
    const { error } = await updateProfile({
      username: profileForm.username.trim(),
      display_name: profileForm.display_name.trim() || null,
    });
    setProfileLoading(false);
    if (error) {
      toast({ title: 'Failed to update profile', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Profile updated' });
      setProfileDialogOpen(false);
    }
  };

  const handleDeleteHomegame = async () => {
    if (!homegame) return;
    setDeleteLoading(true);
    const { error } = await deleteHomegame(homegame.id);
    setDeleteLoading(false);
    setDeleteDialogOpen(false);
    if (error) {
      toast({ title: 'Failed to delete homegame', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Homegame deleted' });
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const openCreateDialog = () => {
    setDialogTab('create');
    setDialogOpen(true);
  };

  const openJoinDialog = () => {
    setDialogTab('join');
    setDialogOpen(true);
  };

  // A signed-in member who opened an invite link lands here (the auth page saved
  // the code and redirected). Offer the join dialog once, prefilled; closing it
  // either way forgets the code so it doesn't reappear on every load.
  const [linkInviteCode, setLinkInviteCode] = useState<string | null>(null);
  useEffect(() => {
    const code = readPendingCode();
    if (!code) return;
    setLinkInviteCode(code);
    clearPendingCode();
    setDialogTab('join');
    setDialogOpen(true);
  }, []);

  const handleSelectIcon = async (iconId: string) => {
    setIconLoading(true);
    const { error } = await updateHomegame({ icon_id: iconId });
    setIconLoading(false);
    if (error) {
      toast({ title: 'Failed to update icon', description: error.message, variant: 'destructive' });
    } else {
      setIconPickerOpen(false);
      toast({ title: 'Icon updated' });
    }
  };

  const handleToggleBadge = async (badgeId: string) => {
    const current = homegame?.disabled_badges ?? [];
    const updated = current.includes(badgeId)
      ? current.filter(id => id !== badgeId)
      : [...current, badgeId];
    const { error } = await updateHomegame({ disabled_badges: updated });
    if (error) {
      toast({ title: 'Failed to update badge', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <>
      <header className="app-header fixed top-0 left-0 right-0 z-50 pt-[env(safe-area-inset-top)]">
        <div aria-hidden="true" className="header-gold"><GoldLight /></div>
        <div className="relative pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] h-14 flex items-center justify-between gap-2 min-w-0">
          <div className="header-home flex items-center gap-1 min-w-0 flex-1">
            {!homegame ? (
              <>
                <img src="/icon-192x192.png" alt="" className="shrink-0 w-10 h-10 rounded-[10px] object-cover" />
                <div className="flex min-h-[44px] min-w-0 flex-col items-start justify-center px-2">
                  <span className="truncate text-[0.9375rem] font-semibold leading-tight">Stack Tracker</span>
                  <span className="text-xs leading-tight text-muted-foreground">No homegame yet</span>
                </div>
              </>
            ) : (
              <>
                {isOwner ? (
                  <button
                    onClick={() => setIconPickerOpen(true)}
                    className="pressable shrink-0 rounded-xl p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Change homegame icon"
                  >
                    <img src={getIconSrc(homegame.icon_id)} alt="" className="w-10 h-10 rounded-[10px] object-cover" />
                  </button>
                ) : (
                  <img src={getIconSrc(homegame.icon_id)} alt="" className="shrink-0 w-10 h-10 rounded-[10px] object-cover" />
                )}

                <button
                  onClick={() => setSwitcherOpen(true)}
                  className="pressable flex min-h-[44px] min-w-0 max-w-[60vw] flex-col items-start justify-center rounded-xl px-2 text-left hover:bg-accent/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring md:max-w-xs"
                  aria-label={`Current homegame ${homegame.name}. Switch homegame`}
                >
                  <span className="flex w-full min-w-0 items-center gap-1">
                    <span className="truncate text-[0.9375rem] font-semibold leading-tight">{homegame.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            {profile && (
              <span className="mr-2 hidden text-sm text-muted-foreground lg:block tabular-nums">
                {profile.username}<span className="text-muted-foreground/80">#{profile.discriminator}</span>
              </span>
            )}
            {!isDesktop && (
              <button
                onClick={() => navigate('/players')}
                className="pressable flex h-11 w-11 items-center justify-center rounded-xl text-foreground hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Players"
              >
                <Users className="h-5 w-5" />
              </button>
            )}
            <button
              // Closing the tour returns focus here.
              ref={(el) => {
                if (returnFocusRef) returnFocusRef.current = el;
              }}
              onClick={() => setClubOpen(true)}
              className="pressable flex h-11 w-11 items-center justify-center rounded-xl text-foreground hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Club menu and settings"
            >
              <LayoutGrid className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Homegame switcher (bottom sheet on mobile) */}
      <Dialog open={switcherOpen} onOpenChange={setSwitcherOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Your homegames</DialogTitle>
            <DialogDescription>Switch tables, start a new game or join one with a code.</DialogDescription>
          </DialogHeader>
          <div className="-mx-3 space-y-1">
            {homegames.map((hg) => {
              const active = homegame?.id === hg.id;
              return (
                <button
                  key={hg.id}
                  onClick={() => {
                    selectHomegame(hg.id);
                    setSwitcherOpen(false);
                  }}
                  className={cn(
                    'pressable flex w-full min-h-[56px] items-center gap-3 rounded-2xl px-3 text-left',
                    active ? 'bg-secondary' : 'hover:bg-secondary/60'
                  )}
                  aria-current={active ? 'true' : undefined}
                >
                  <img src={getIconSrc(hg.icon_id)} alt="" className="h-9 w-9 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold">{hg.name}</span>
                    <span className="text-sm capitalize text-muted-foreground">{hg.role}</span>
                  </span>
                  {active && <Check className="h-5 w-5 text-gold" aria-label="Current" />}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button variant="secondary" onClick={() => { setSwitcherOpen(false); openCreateDialog(); }}>
              <Plus /> Create
            </Button>
            <Button variant="secondary" onClick={() => { setSwitcherOpen(false); openJoinDialog(); }}>
              <UserPlus /> Join with code
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Club sheet: replaces the old gear dropdown */}
      <Dialog open={clubOpen} onOpenChange={setClubOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Club</DialogTitle>
            {profile ? (
              <DialogDescription>
                Signed in as <span className="text-foreground">{profile.display_name || profile.username}</span>{' '}
                <span className="tabular-nums">({profile.username}#{profile.discriminator})</span>
              </DialogDescription>
            ) : (
              <DialogDescription>Settings for you and this homegame.</DialogDescription>
            )}
          </DialogHeader>

          {/* Owners get two rows of three, everyone else one row of four. */}
          <div className={cn('grid gap-y-2 py-1', isOwner ? 'grid-cols-3' : 'grid-cols-4')}>
            <ClubTile icon={Users} label="Players" onClick={fromClub(() => navigate('/players'))} />
            <ClubTile icon={Calculator} label="Calculator" onClick={fromClub(() => navigate('/calculator'))} />
            <ClubTile
              icon={Spade}
              label={oneOff ? 'Resume game' : 'One-off'}
              count={oneOff?.players.length}
              onClick={fromClub(() => navigate('/one-off'))}
            />
            <ClubTile icon={UserPen} label="Profile" onClick={fromClub(openProfileDialog)} />
            {isOwner && (
              <>
                <ClubTile icon={Shield} label="Members" onClick={fromClub(() => navigate('/members'))} />
                <ClubTile icon={Image} label="Icon" onClick={fromClub(() => setIconPickerOpen(true))} />
              </>
            )}
          </div>

          {(isOwner || showNotificationsRow) && (
            <div className="-mx-3">
              {isOwner && (
                <>
                  <ClubRow icon={Link} label="Invites" onClick={fromClub(() => navigate('/invites'))} />
                  <ClubRow icon={Award} label="Badges" onClick={fromClub(() => setBadgesDialogOpen(true))} />
                </>
              )}
              {showNotificationsRow && (
                <ClubRow
                  icon={isSubscribed ? BellOff : Bell}
                  label={isSubscribed ? 'Disable notifications' : 'Enable notifications'}
                  onClick={fromClub(handleToggleNotifications)}
                />
              )}
            </div>
          )}

          {/* Shown to everyone (no homegame too); account exits kept apart from everyday settings */}
          <div className="-mx-3 mt-1">
            <ClubRow icon={Compass} label="Take the tour" onClick={fromClub(openTour)} />
            <ClubRow icon={LogOut} label="Sign out" onClick={fromClub(handleSignOut)} />
            {isOwner && (
              <ClubRow icon={Trash2} label="Delete homegame" destructive onClick={fromClub(() => setDeleteDialogOpen(true))} />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <HomegameDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setLinkInviteCode(null);
        }}
        defaultTab={dialogTab}
        initialInviteCode={dialogTab === 'join' ? linkInviteCode : null}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{homegame?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the homegame and all its data — sessions, players, and results. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteHomegame}
              disabled={deleteLoading}
              className="bg-destructive text-destructive-foreground bg-none shadow-none hover:bg-destructive/90"
            >
              {deleteLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Homegame
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={iconPickerOpen} onOpenChange={setIconPickerOpen}>
        <DialogContent className="flex flex-col sm:max-w-sm max-h-[85vh]">
          <DialogHeader className="shrink-0">
            <DialogTitle>Homegame icon</DialogTitle>
            <DialogDescription>Everyone in the homegame sees it.</DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 pr-1">
          <div className="grid grid-cols-4 gap-2 mt-2 pb-2">
            {HOMEGAME_ICONS.map((icon) => (
              <button
                key={icon.id}
                onClick={() => handleSelectIcon(icon.id)}
                disabled={iconLoading}
                aria-pressed={homegame?.icon_id === icon.id}
                className={cn('pressable relative rounded-2xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring', homegame?.icon_id === icon.id ? 'bg-foreground text-background' : 'hover:bg-secondary')}
              >
                <img src={icon.src} alt={icon.label} className="w-full aspect-square object-cover rounded-xl" />
                <span className={cn('mt-1 block truncate text-center text-xs', homegame?.icon_id !== icon.id && 'text-muted-foreground')}>{icon.label}</span>
                {iconLoading && homegame?.icon_id !== icon.id && null}
              </button>
            ))}
          </div>
          </div>
          {iconLoading && (
            <div className="flex justify-center mt-2 shrink-0">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={badgesDialogOpen} onOpenChange={setBadgesDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Badges</DialogTitle>
            <DialogDescription>Choose which ones this homegame plays for.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            {Object.values(BADGE_DEFINITIONS).map((badge) => {
              const isDisabled = (homegame?.disabled_badges ?? []).includes(badge.id);
              const img = badge.id === 'heater'
                ? getHeaterImage(3)
                : badge.id === 'ice_cold'
                  ? getColdImage(3)
                  : getStaticBadgeImage(badge.id);
              return (
                <div key={badge.id} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {img ? (
                      <img src={img} alt={badge.name} className="h-10 w-10 shrink-0 object-contain" />
                    ) : (
                      <span className="text-lg w-10 text-center">{badge.emoji}</span>
                    )}
                    <div>
                      <p className="font-semibold">{badge.name}</p>
                      <p className="text-sm text-muted-foreground">{badge.description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={!isDisabled}
                    onCheckedChange={() => handleToggleBadge(badge.id)}
                    aria-label={`Show the ${badge.name} badge`}
                  />
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Your profile</DialogTitle>
            <DialogDescription>Update your display name and username.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateProfile} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="display-name">Display name</Label>
              <Input
                id="display-name"
                placeholder="Your name"
                autoComplete="nickname"
                value={profileForm.display_name}
                onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="username"
                value={profileForm.username}
                onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                autoComplete="username"
                autoCapitalize="none"
                maxLength={20}
                required
              />
              <p className="text-sm text-muted-foreground">Shown as {profileForm.username || 'username'}#{profile?.discriminator}</p>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={profileLoading}>
              {profileLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </form>
          <DeleteAccountSection onDeleted={() => setProfileDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}


interface ClubTileProps {
  icon: typeof Users;
  label: string;
  /** Players in the game this resumes. */
  count?: number;
  onClick: () => void;
}

function ClubTile({ icon: Icon, label, count, onClick }: ClubTileProps) {
  return (
    <button
      onClick={onClick}
      aria-label={count === undefined ? undefined : `${label}, ${count} players`}
      className="pressable group flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-secondary transition-colors group-hover:bg-accent">
        <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
        {count !== undefined && (
          <span className="absolute -right-1 -top-1 flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full bg-gold px-1 text-xs font-bold tabular-nums text-primary-foreground">
            {count}
          </span>
        )}
      </span>
      {label}
    </button>
  );
}

function ClubRow({ icon: Icon, label, onClick, destructive }: { icon: typeof Users; label: string; onClick: () => void; destructive?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full min-h-[52px] items-center gap-3.5 rounded-2xl px-3 text-left text-base font-medium transition-colors hover:bg-accent focus:outline-none focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        destructive ? 'text-destructive' : 'text-foreground'
      )}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">{label}</span>
      <ChevronRight className="h-4 w-4 text-muted-foreground/60" aria-hidden="true" />
    </button>
  );
}
