import { useCallback, useEffect, useMemo, useState } from 'react';
import { CabinetAcademyView } from './components/CabinetAcademyView.tsx';
import {
  FunnelStepsView,
  TeamAndIntegrationView,
  WarmupAutomationView,
} from './components/CabinetAutomationViews.tsx';
import {
  ConsultationsView,
  ContactsView,
  LeadsView,
  OrdersPaymentsView,
} from './components/CabinetOperationsViews.tsx';
import { CabinetSidebar } from './components/CabinetShell.tsx';
import { PublicFunnelView } from './components/PublicFunnelView.tsx';
import { TeamAuthModal } from './components/TeamAuthModal.tsx';
import { TopBar } from './components/TopBar.tsx';
import { funnelApi } from './lib/funnelApi.ts';
import {
  LeadStatus,
  StaffRole,
  WarmupQueueStatus,
  type AppViewMode,
  type AuthUser,
  type CabinetSection,
  type Consultation,
  type EngineStatus,
  type FunnelState,
  type FunnelStep,
  type Lead,
  type TeamMember,
  type WarmupMessage,
} from './types/funnel.ts';

const SECTION_TITLES: Record<CabinetSection, string> = {
  leads: 'Воронка и лиды',
  contacts: 'Контакты',
  consultations: 'Консультации',
  orders: 'Заказы и оплаты',
  steps: 'Шаги воронки',
  warmup: 'Прогрев и расписание',
  academy: 'Академия и скрипты',
  team: 'Команда и бэкенд',
};

export default function App() {
  const [publicSteps, setPublicSteps] = useState<FunnelStep[]>([]);
  const [cabinetState, setCabinetState] = useState<FunnelState | null>(null);
  const [engineStatus, setEngineStatus] = useState<EngineStatus>({
    connected: true,
    engineUrl: 'https://api.178-219-159-144.sslip.io',
    hasCustomKey: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState<AppViewMode>('funnel');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [pendingUser, setPendingUser] = useState<AuthUser | null>(null);
  const [currentMember, setCurrentMember] = useState<TeamMember | null>(null);
  const [sessionManagedStaff, setSessionManagedStaff] = useState<TeamMember[]>([]);

  const [lastAutomation, setLastAutomation] = useState<{
    lastRunAt: string | null;
    lastProcessed: number;
  }>({ lastRunAt: null, lastProcessed: 0 });

  const [activeSection, setActiveSection] = useState<CabinetSection>('leads');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadPublicData = useCallback(async () => {
    try {
      const [steps, status] = await Promise.all([
        funnelApi.getPublicFunnelSteps(),
        funnelApi.getEngineStatus(),
      ]);
      setPublicSteps(steps);
      setEngineStatus(status);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось подключиться к бэкенду воронки');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCabinet = useCallback(
    async (automationOverride?: { lastRunAt: string | null; lastProcessed: number }) => {
      const data = await funnelApi.getCabinetState(automationOverride ?? lastAutomation);
      setCabinetState(data);
      const activeSteps = data.funnel_steps.filter((s) => s.is_active);
      if (activeSteps.length > 0) {
        setPublicSteps(activeSteps);
      }
    },
    [lastAutomation],
  );

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  const mergedCabinetState = useMemo<FunnelState | null>(() => {
    if (!cabinetState) return null;
    const byUserId = new Map<string, TeamMember>();
    for (const m of cabinetState.team_members) {
      byUserId.set(m.user_id, m);
    }
    for (const m of sessionManagedStaff) {
      byUserId.set(m.user_id, m);
    }
    return {
      ...cabinetState,
      team_members: Array.from(byUserId.values()),
    };
  }, [cabinetState, sessionManagedStaff]);

  async function handleAuthSuccess(user: AuthUser, member: TeamMember) {
    setAuthUser(user);
    setPendingUser(null);
    setCurrentMember(member);
    setSessionManagedStaff((prev) => {
      const rest = prev.filter((m) => m.user_id !== member.user_id);
      return [member, ...rest];
    });
    setAuthModalOpen(false);
    setActiveSection('leads');
    setViewMode('cabinet');
    await refreshCabinet();
  }

  async function handleLogout() {
    await funnelApi.logout();
    setAuthUser(null);
    setPendingUser(null);
    setCurrentMember(null);
    setCabinetState(null);
    setSessionManagedStaff([]);
    setViewMode('funnel');
    setAuthModalOpen(false);
    await loadPublicData();
  }

  async function handleSubmitIntake(payload: Parameters<typeof funnelApi.submitIntake>[0]) {
    const res = await funnelApi.submitIntake(payload);
    if (currentMember) {
      await refreshCabinet();
    }
    return res;
  }

  async function handleConfirmPaymentWebhook(orderId: number, amount: number) {
    await funnelApi.triggerPaymentWebhook({
      order_id: orderId,
      amount,
      status: 'succeeded',
      provider: 'yookassa',
    });
    if (currentMember) {
      await refreshCabinet();
    }
  }

  async function handleUpdateLead(
    leadId: number,
    patch: Partial<Pick<Lead, 'status' | 'curator_id' | 'current_step_id' | 'notes'>>,
  ) {
    await funnelApi.updateLead(leadId, patch);
    await refreshCabinet();
  }

  async function handleCreateContact(payload: Parameters<typeof funnelApi.createContact>[0]) {
    await funnelApi.createContact(payload);
    await refreshCabinet();
  }

  async function handleUpdateConsultation(
    id: number,
    patch: Partial<Pick<Consultation, 'status' | 'curator_id' | 'meeting_link'>>,
  ) {
    await funnelApi.updateConsultation(id, patch);
    await refreshCabinet();
  }

  async function handleCreateStep(payload: Parameters<typeof funnelApi.createFunnelStep>[0]) {
    await funnelApi.createFunnelStep(payload);
    await refreshCabinet();
  }

  async function handleToggleStepActive(step: FunnelStep) {
    await funnelApi.updateFunnelStep(step.id, { is_active: !step.is_active });
    await refreshCabinet();
  }

  async function handleCreateWarmup(payload: Parameters<typeof funnelApi.createWarmupMessage>[0]) {
    await funnelApi.createWarmupMessage(payload);
    await refreshCabinet();
  }

  async function handleToggleWarmupActive(msg: WarmupMessage) {
    await funnelApi.updateWarmupMessage(msg.id, { is_active: !msg.is_active });
    await refreshCabinet();
  }

  async function handleRunWorker() {
    const res = await funnelApi.runWarmupWorker();
    const nextMeta = {
      lastRunAt: new Date().toISOString(),
      lastProcessed: res.processed ?? 0,
    };
    setLastAutomation(nextMeta);
    await refreshCabinet(nextMeta);
    return res;
  }

  async function handleUpsertMember(payload: Parameters<typeof funnelApi.upsertTeamMember>[0]) {
    const saved = await funnelApi.upsertTeamMember(payload);
    setSessionManagedStaff((prev) => {
      const rest = prev.filter((m) => m.user_id !== saved.user_id);
      return [saved, ...rest];
    });
    if (currentMember && saved.user_id === currentMember.user_id) {
      setCurrentMember(saved);
    }
    await refreshCabinet();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B0E] flex items-center justify-center p-8">
        <div className="w-full max-w-4xl space-y-4">
          <div className="h-10 w-48 bg-white/10 rounded-lg" />
          <div className="h-64 bg-[#12161E] border border-white/10 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#090B0E] flex items-center justify-center p-6">
        <div className="bg-[#12161E] border border-white/10 rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <h1 className="text-lg font-semibold text-white">Ошибка подключения</h1>
          <p className="text-sm text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadPublicData();
            }}
            className="px-4 py-2 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
          >
            Повторить
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === 'funnel' || !currentMember || !mergedCabinetState) {
    return (
      <>
        <PublicFunnelView
          funnelSteps={publicSteps}
          curators={
            mergedCabinetState?.team_members.filter(
              (m) => m.is_active && (m.role === StaffRole.Curator || m.role === StaffRole.Admin),
            ) ?? []
          }
          consultations={mergedCabinetState?.consultations ?? []}
          isAuthenticatedStaff={Boolean(currentMember && mergedCabinetState)}
          isSignedInAdmin={currentMember?.role === StaffRole.Admin}
          onOpenAuthModal={() => setAuthModalOpen(true)}
          onOpenCabinet={() => setViewMode('cabinet')}
          onSubmitIntake={handleSubmitIntake}
          onConfirmTestPayment={handleConfirmPaymentWebhook}
        />
        {authModalOpen && (
          <TeamAuthModal
            pendingUser={pendingUser}
            onClose={() => setAuthModalOpen(false)}
            onAuthSuccess={handleAuthSuccess}
            onNeedsRoleSetup={(user) => setPendingUser(user)}
            onLogout={handleLogout}
          />
        )}
      </>
    );
  }

  const newLeadsCount = mergedCabinetState.leads.filter((l) => l.status === LeadStatus.New).length;
  const pendingQueueCount = mergedCabinetState.warmup_queue.filter(
    (q) => q.status === WarmupQueueStatus.Pending,
  ).length;

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex text-zinc-950">
      <CabinetSidebar
        currentMember={currentMember}
        userEmail={authUser?.email ?? currentMember.email}
        activeSection={activeSection}
        onSectionChange={(sec) => {
          if (sec === 'team' && currentMember.role !== StaffRole.Admin) return;
          setActiveSection(sec);
        }}
        newLeadsCount={newLeadsCount}
        pendingQueueCount={pendingQueueCount}
        onExitToFunnel={() => setViewMode('funnel')}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          breadcrumbs={['Автоворонка', SECTION_TITLES[activeSection]]}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          primaryAction={
            <button
              type="button"
              onClick={() => setViewMode('funnel')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0E1117] hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Открыть воронку
            </button>
          }
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'leads' && (
            <LeadsView
              state={mergedCabinetState}
              currentMember={currentMember}
              onUpdateLead={handleUpdateLead}
            />
          )}

          {activeSection === 'contacts' && (
            <ContactsView state={mergedCabinetState} onCreateContact={handleCreateContact} />
          )}

          {activeSection === 'consultations' && (
            <ConsultationsView
              state={mergedCabinetState}
              currentMember={currentMember}
              onUpdateConsultation={handleUpdateConsultation}
            />
          )}

          {activeSection === 'orders' && (
            <OrdersPaymentsView
              state={mergedCabinetState}
              currentMember={currentMember}
              onConfirmPaymentWebhook={handleConfirmPaymentWebhook}
            />
          )}

          {activeSection === 'steps' && (
            <FunnelStepsView
              state={mergedCabinetState}
              currentMember={currentMember}
              onCreateStep={handleCreateStep}
              onToggleStepActive={handleToggleStepActive}
            />
          )}

          {activeSection === 'warmup' && (
            <WarmupAutomationView
              state={mergedCabinetState}
              currentMember={currentMember}
              onCreateWarmup={handleCreateWarmup}
              onToggleWarmupActive={handleToggleWarmupActive}
              onRunWorker={handleRunWorker}
            />
          )}

          {activeSection === 'academy' && (
            <CabinetAcademyView
              state={mergedCabinetState}
              currentMember={currentMember}
              onOpenWarmup={() => setActiveSection('warmup')}
            />
          )}

          {activeSection === 'team' && currentMember.role === StaffRole.Admin && (
            <TeamAndIntegrationView
              state={mergedCabinetState}
              engineUrl={engineStatus.engineUrl}
              onUpsertMember={handleUpsertMember}
            />
          )}
        </main>
      </div>
    </div>
  );
}
