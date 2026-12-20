import { useCallback, useEffect, useMemo, useState } from 'react';
import { CommodityDetailDrawer } from './components/CommodityDetailDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, NavTab } from './components/Header';
import { UtilityBar } from './components/LanguageBar';
import { PredictionsView } from './components/PredictionsView';
import { PricesDashboard } from './components/PricesDashboard';
import { RegistrationModal } from './components/RegistrationModal';
import { ReportsView } from './components/ReportsView';
import { SourcesView } from './components/SourcesView';
import { SplashScreen } from './components/SplashScreen';
import { SubmitPriceModal } from './components/SubmitPriceModal';
import { buildMarketViews, COMMODITIES, MARKET_AREAS } from './data/markets';
import { I18nProvider, useI18n } from './lib/i18n';
import {
  authHeaders,
  MemberRole,
  PublicAccount,
  setStoredSessionToken,
} from './lib/registration';
import {
  ComputedCommodityMarketView,
  PredictionResult,
  PriceReport,
  PriceUnit,
  QualityGrade,
  ReportRole,
  SavedPredictionDoc,
} from './types/market';

function PricexactInner() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<NavTab>('prices');
  const [selectedMarketId, setSelectedMarketId] = useState<string>(MARKET_AREAS[0].id); // Howrah Dakshin
  const [selectedPredictCommodityId, setSelectedPredictCommodityId] = useState<string>(
    COMMODITIES[0].id,
  );
  const [activeDrawerCommodityId, setActiveDrawerCommodityId] = useState<string | null>(null);

  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalCommodityId, setReportModalCommodityId] = useState<string | undefined>(
    undefined,
  );
  const [editingReport, setEditingReport] = useState<PriceReport | null>(null);

  const [account, setAccount] = useState<PublicAccount | null>(null);
  const [communityReports, setCommunityReports] = useState<PriceReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [savedPredictions, setSavedPredictions] = useState<SavedPredictionDoc[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const fetchSession = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/session', {
        credentials: 'same-origin',
        headers: authHeaders(),
      });
      if (!resp.ok) return;
      const data = await resp.json();
      setAccount(data?.account || null);
    } catch {
      // keep unauthenticated view open for browsing
    }
  }, []);

  const fetchPublicReports = useCallback(async () => {
    try {
      const resp = await fetch('/api/reports', {
        credentials: 'same-origin',
      });
      if (!resp.ok) return;
      const data = await resp.json();
      setCommunityReports(Array.isArray(data?.reports) ? data.reports : []);
    } catch {
      // non-fatal
    } finally {
      setLoadingReports(false);
    }
  }, []);

  const fetchPredictions = useCallback(async () => {
    try {
      const resp = await fetch('/api/predictions', {
        credentials: 'same-origin',
        headers: authHeaders(),
      });
      if (!resp.ok) return;
      const data = await resp.json();
      setSavedPredictions(Array.isArray(data?.predictions) ? data.predictions : []);
    } catch {
      // non-fatal
    }
  }, []);

  // Load session + public reports immediately (browsing prices requires NO registration)
  useEffect(() => {
    void fetchSession();
    void fetchPublicReports();
  }, [fetchSession, fetchPublicReports]);

  // Load saved predictions when authenticated
  useEffect(() => {
    if (!account) {
      setSavedPredictions([]);
      return;
    }
    void fetchPredictions();
  }, [account, fetchPredictions]);

  const selectedMarket = useMemo(
    () => MARKET_AREAS.find((m) => m.id === selectedMarketId) || MARKET_AREAS[0],
    [selectedMarketId],
  );

  const marketViews = useMemo(
    () => buildMarketViews(selectedMarket, communityReports),
    [selectedMarket, communityReports],
  );

  const activeDrawerView: ComputedCommodityMarketView | null = useMemo(
    () => marketViews.find((v) => v.commodity.id === activeDrawerCommodityId) || null,
    [marketViews, activeDrawerCommodityId],
  );

  const totalCrowdReportsForMarket = useMemo(
    () => communityReports.filter((r) => r.marketArea === selectedMarket.name).length,
    [communityReports, selectedMarket.name],
  );

  const handleRegister = async (payload: {
    role: MemberRole;
    mobileNumber: string;
    location?: string;
  }) => {
    const resp = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) {
      if (data?.error === 'DUPLICATE_MOBILE') {
        throw new Error('DUPLICATE_MOBILE');
      }
      if (data?.error === 'URBAN_LOCATION') {
        throw new Error(`URBAN_LOCATION:${data?.reason || data?.message || 'Urban area restricted.'}`);
      }
      throw new Error(data?.message || data?.error || 'Registration failed.');
    }
    if (data?.token) {
      setStoredSessionToken(data.token);
    }
    setAccount(data.account as PublicAccount);
    showToast(
      payload.role === 'farmer'
        ? 'Farmer registered with mobile & rural location.'
        : 'Customer registered with mobile number.',
    );
  };

  const handleLogin = async (mobileNumber: string) => {
    const resp = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobileNumber }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      if (data?.error === 'ACCOUNT_NOT_FOUND') {
        throw new Error('ACCOUNT_NOT_FOUND');
      }
      throw new Error(data?.message || data?.error || 'Unable to log in.');
    }
    if (data?.token) {
      setStoredSessionToken(data.token);
    }
    setAccount(data.account as PublicAccount);
    showToast('Logged in successfully.');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: authHeaders(),
    }).catch(() => {});
    setStoredSessionToken(null);
    setAccount(null);
    setSavedPredictions([]);
    showToast('Logged out.');
  };

  const handleOpenNewReport = (commodityId?: string) => {
    setEditingReport(null);
    setReportModalCommodityId(commodityId);
    if (!account) {
      setRegistrationModalOpen(true);
      return;
    }
    setReportModalOpen(true);
  };

  const handleEditReport = (report: PriceReport) => {
    setEditingReport(report);
    setReportModalCommodityId(report.commodityId);
    setReportModalOpen(true);
  };

  const handleSubmitReport = async (payload: {
    commodityId: string;
    marketArea: string;
    role: ReportRole;
    pricePerUnit: number;
    unit: PriceUnit;
    quantity: number;
    qualityGrade: QualityGrade;
    notes: string;
    editingId?: string;
  }) => {
    if (!account) {
      throw new Error('Register with your mobile number before submitting prices.');
    }

    if (payload.editingId) {
      const resp = await fetch(`/api/reports/${encodeURIComponent(payload.editingId)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          pricePerUnit: payload.pricePerUnit,
          quantity: payload.quantity,
          qualityGrade: payload.qualityGrade,
          notes: payload.notes,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.message || data?.error || 'Could not update report.');
      }
      setCommunityReports((prev) =>
        prev.map((r) => (r.id === payload.editingId ? (data.report as PriceReport) : r)),
      );
      showToast('Price report updated.');
      return;
    }

    const commodity = COMMODITIES.find((c) => c.id === payload.commodityId);
    if (!commodity) throw new Error('Selected commodity not found.');

    const resp = await fetch('/api/reports', {
      method: 'POST',
      credentials: 'same-origin',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        commodityId: commodity.id,
        commodityName: commodity.name,
        category: commodity.category,
        marketArea: payload.marketArea,
        pricePerUnit: payload.pricePerUnit,
        unit: payload.unit,
        quantity: payload.quantity,
        qualityGrade: payload.qualityGrade,
        notes: payload.notes,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      if (data?.error === 'DAILY_LIMIT_REACHED') {
        throw new Error('DAILY_LIMIT_REACHED');
      }
      throw new Error(data?.message || data?.error || 'Could not publish report.');
    }
    setCommunityReports((prev) => [data.report as PriceReport, ...prev]);
    showToast(`Published ${commodity.name} report for ${payload.marketArea}.`);
  };

  const handleDeleteReport = async (report: PriceReport) => {
    const resp = await fetch(`/api/reports/${encodeURIComponent(report.id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: authHeaders(),
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      showToast(data?.message || 'Unable to delete report.');
      return;
    }
    setCommunityReports((prev) => prev.filter((r) => r.id !== report.id));
    showToast('Price report deleted.');
  };

  const handleSavePrediction = async (payload: {
    commodityId: string;
    commodityName: string;
    marketArea: string;
    horizonDays: number;
    result: PredictionResult;
    currentPrice: number;
  }) => {
    if (!account) {
      setRegistrationModalOpen(true);
      throw new Error('Register to save forecasts.');
    }
    const resp = await fetch('/api/predictions', {
      method: 'POST',
      credentials: 'same-origin',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        commodityId: payload.commodityId,
        commodityName: payload.commodityName,
        marketArea: payload.marketArea,
        horizonDays: payload.horizonDays,
        direction: payload.result.direction,
        currentPrice: payload.currentPrice,
        predictedMin: payload.result.predictedMin,
        predictedMax: payload.result.predictedMax,
        expectedChangePct: payload.result.expectedChangePct,
        confidence: payload.result.confidence,
        summary: payload.result.summary,
        keyFactors: payload.result.keyFactors,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data?.message || data?.error || 'Unable to save forecast.');
    }
    setSavedPredictions((prev) => [data.prediction as SavedPredictionDoc, ...prev]);
    showToast('Forecast saved to your account.');
  };

  const handleDeletePrediction = async (id: string) => {
    const resp = await fetch(`/api/predictions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: authHeaders(),
    });
    if (!resp.ok) {
      showToast('Unable to remove saved forecast.');
      return;
    }
    setSavedPredictions((prev) => prev.filter((p) => p.id !== id));
    showToast('Saved forecast removed.');
  };

  const handleQuickPredict = (commodityId: string) => {
    setSelectedPredictCommodityId(commodityId);
    setActiveDrawerCommodityId(null);
    setActiveTab('predictions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F4] text-[#111C16]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenReportModal={() => handleOpenNewReport()}
      />

      <UtilityBar
        account={account}
        onOpenRegister={() => setRegistrationModalOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'prices' && (
          <PricesDashboard
            selectedMarket={selectedMarket}
            onSelectMarket={setSelectedMarketId}
            views={marketViews}
            totalCrowdReportsForMarket={totalCrowdReportsForMarket}
            onOpenCommodity={(view) => setActiveDrawerCommodityId(view.commodity.id)}
            onQuickPredict={handleQuickPredict}
            onOpenReportModal={handleOpenNewReport}
          />
        )}

        {activeTab === 'predictions' && (
          <PredictionsView
            selectedMarket={selectedMarket}
            onSelectMarket={setSelectedMarketId}
            selectedCommodityId={selectedPredictCommodityId}
            onSelectCommodityId={setSelectedPredictCommodityId}
            marketViews={marketViews}
            allReports={communityReports}
            account={account}
            savedPredictions={savedPredictions}
            onOpenRegistration={() => setRegistrationModalOpen(true)}
            onSavePrediction={handleSavePrediction}
            onDeletePrediction={handleDeletePrediction}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            selectedMarketName={selectedMarket.name}
            reports={communityReports}
            account={account}
            loadingReports={loadingReports}
            onOpenRegistration={() => setRegistrationModalOpen(true)}
            onLogout={handleLogout}
            onOpenNewReport={() => handleOpenNewReport()}
            onEditReport={handleEditReport}
            onDeleteReport={handleDeleteReport}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesView
            selectedMarket={selectedMarket}
            onSelectMarket={(id) => {
              setSelectedMarketId(id);
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#DCE1D9] bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#526158]">
          <div>
            <span className="font-display font-semibold text-[#111C16]">Pricexact</span>
            <span className="mx-2 text-[#CBD3C7]" aria-hidden="true">·</span>
            <span>{t('footerTagline')}</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('prices')}
              className="hover:text-[#111C16] cursor-pointer"
            >
              {t('navPrices')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('predictions')}
              className="hover:text-[#111C16] cursor-pointer"
            >
              {t('navPredictions')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="hover:text-[#111C16] cursor-pointer"
            >
              {t('navReports')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sources')}
              className="hover:text-[#111C16] cursor-pointer"
            >
              {t('navSources')}
            </button>
          </div>
        </div>
      </footer>

      <CommodityDetailDrawer
        view={activeDrawerView}
        market={selectedMarket}
        reports={communityReports}
        onClose={() => setActiveDrawerCommodityId(null)}
        onPredict={handleQuickPredict}
        onReportPrice={(commodityId) => {
          setActiveDrawerCommodityId(null);
          handleOpenNewReport(commodityId);
        }}
      />

      <RegistrationModal
        isOpen={registrationModalOpen}
        onClose={() => setRegistrationModalOpen(false)}
        account={account}
        onRegister={handleRegister}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      <SubmitPriceModal
        isOpen={reportModalOpen}
        onClose={() => {
          setReportModalOpen(false);
          setEditingReport(null);
        }}
        defaultMarketArea={selectedMarket.name}
        defaultCommodityId={reportModalCommodityId}
        editingReport={editingReport}
        allReports={communityReports}
        account={account}
        onOpenRegistration={() => setRegistrationModalOpen(true)}
        onEditExistingReport={(existing) => {
          setEditingReport(existing);
        }}
        onSubmitReport={handleSubmitReport}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111C16] text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <PricexactInner />
      </I18nProvider>
    </ErrorBoundary>
  );
}
