'use client';

import { useState, useMemo } from 'react';
import Script from 'next/script';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import StatsView from './components/StatsView';
import DateFilterPanel from './components/DateFilterPanel';
import MediaAnalyticsView from './components/MediaAnalyticsView';
import ResponseAnalyticsView from './components/ResponseAnalyticsView';
import RentOverviewView from './components/RentOverviewView';
import { SpreadsheetData } from './types/spreadsheet.types';
import { DateFilter } from './types/filter.types';
import {
  detectDateColumn,
  filterDataByPeriod,
  getAvailableMonths,
  getDateRange,
} from './utils/dateFilter';
import { loadFromGoogleSheets, SheetsAccessError } from './utils/sheetsLoader';
import {
  GOOGLE_AUTH_SCRIPT_URL,
  isTokenValid,
  requestAccessToken,
  type AccessToken,
} from './utils/googleAuth';

export default function Home() {
  const [spreadsheetData, setSpreadsheetData] = useState<SpreadsheetData | null>(null);
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilter>({ period: 'all' });
  const [showMediaAnalytics, setShowMediaAnalytics] = useState(false);
  const [showResponseAnalytics, setShowResponseAnalytics] = useState(false);
  const [showRentOverview, setShowRentOverview] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState<AccessToken | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Googleスプレッドシートからデータを読み込む（未ログイン・期限切れの場合は先にログインする）
  const loadData = async () => {
    setError(null);
    try {
      const activeToken = isTokenValid(token) ? token : await requestAccessToken();
      setToken(activeToken);
      setIsLoading(true);
      const data = await loadFromGoogleSheets(activeToken.value);
      setSpreadsheetData(data);
      setSelectedColumn(data.headers[0] ?? null);
    } catch (err) {
      if (err instanceof SheetsAccessError) {
        setToken(null);
        setSpreadsheetData(null);
      }
      setError(err instanceof Error ? err.message : 'データの読み込みに失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectColumn = (column: string) => {
    setSelectedColumn(column);
    // サイドバークリック時にパネルを閉じる
    setShowMediaAnalytics(false);
    setShowResponseAnalytics(false);
    setShowRentOverview(false);
  };

  const handleReload = () => {
    loadData();
  };

  // 日付カラムの検出
  const dateColumn = useMemo(() => {
    return spreadsheetData ? detectDateColumn(spreadsheetData) : null;
  }, [spreadsheetData]);

  // フィルタリングされたデータ
  const filteredData = useMemo(() => {
    if (!spreadsheetData || !dateColumn) return spreadsheetData;
    return filterDataByPeriod(spreadsheetData, dateColumn, dateFilter);
  }, [spreadsheetData, dateColumn, dateFilter]);

  // 利用可能な月のリスト
  const availableMonths = useMemo(() => {
    if (!spreadsheetData || !dateColumn) return [];
    return getAvailableMonths(spreadsheetData, dateColumn);
  }, [spreadsheetData, dateColumn]);

  // 日付範囲
  const dateRange = useMemo(() => {
    if (!spreadsheetData || !dateColumn) return null;
    return getDateRange(spreadsheetData, dateColumn);
  }, [spreadsheetData, dateColumn]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Script src={GOOGLE_AUTH_SCRIPT_URL} />
      {!token ? (
        <LoginScreen error={error} onLogin={loadData} />
      ) : isLoading ? (
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">データを読み込み中...</p>
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center max-w-md">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
                <h2 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">
                  エラーが発生しました
                </h2>
                <p className="text-gray-700 dark:text-gray-300 mb-4">{error}</p>
                <button
                  onClick={handleReload}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors cursor-pointer"
                >
                  再読み込み
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : spreadsheetData ? (
        <div className="h-screen flex flex-col">
          {/* ヘッダー */}
          <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {spreadsheetData.fileName}
                </h1>
                <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400 mt-1">
                  <span>
                    データ行数: {filteredData?.rows.length.toLocaleString() || 0} / {spreadsheetData.rows.length.toLocaleString()}
                  </span>
                  <span>カラム数: {spreadsheetData.headers.length}</span>
                  <span>
                    取得日時: {spreadsheetData.uploadedAt.toLocaleString('ja-JP')}
                  </span>
                  {dateColumn && (
                    <span className="text-blue-600 dark:text-blue-400">
                      期間フィルター: 有効
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                {dateColumn && (
                  <>
                    <button
                      onClick={() => {
                        setShowMediaAnalytics(!showMediaAnalytics);
                        setShowResponseAnalytics(false);
                        setShowRentOverview(false);
                      }}
                      className={`px-4 py-2 rounded-lg transition-colors cursor-pointer ${
                        showMediaAnalytics
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      媒体別分析
                    </button>
                    <button
                      onClick={() => {
                        setShowResponseAnalytics(!showResponseAnalytics);
                        setShowMediaAnalytics(false);
                        setShowRentOverview(false);
                      }}
                      className={`px-4 py-2 rounded-lg transition-colors cursor-pointer ${
                        showResponseAnalytics
                          ? 'bg-indigo-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      回答数分析
                    </button>
                    <button
                      onClick={() => {
                        setShowRentOverview(!showRentOverview);
                        setShowMediaAnalytics(false);
                        setShowResponseAnalytics(false);
                      }}
                      className={`px-4 py-2 rounded-lg transition-colors cursor-pointer ${
                        showRentOverview
                          ? 'bg-amber-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      希望家賃上限分析
                    </button>
                  </>
                )}
                <button
                  onClick={handleReload}
                  disabled={isLoading}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? '読み込み中...' : '再読み込み'}
                </button>
              </div>
            </div>
          </header>

          {/* メインコンテンツ */}
          {showRentOverview && spreadsheetData && dateColumn ? (
            <RentOverviewView
              csvData={spreadsheetData}
              onClose={() => setShowRentOverview(false)}
            />
          ) : (
            <div className="flex flex-1 overflow-hidden">
              <Sidebar
                headers={spreadsheetData.headers}
                selectedColumn={selectedColumn}
                onSelectColumn={handleSelectColumn}
              />

              <div className="flex-1 overflow-y-auto p-6">
                <div className="max-w-6xl mx-auto space-y-6">
                  {/* 媒体別分析パネル */}
                  {showMediaAnalytics && dateColumn && spreadsheetData && (
                    <MediaAnalyticsView
                      csvData={spreadsheetData}
                      dateColumn={dateColumn}
                      availableMonths={availableMonths}
                      minDate={dateRange?.min}
                      maxDate={dateRange?.max}
                    />
                  )}

                  {/* 回答数分析パネル */}
                  {showResponseAnalytics && dateColumn && spreadsheetData && (
                    <ResponseAnalyticsView
                      csvData={spreadsheetData}
                      dateColumn={dateColumn}
                    />
                  )}

                  {/* 期間フィルター */}
                  {!showMediaAnalytics && !showResponseAnalytics && dateColumn && (
                    <DateFilterPanel
                      filter={dateFilter}
                      availableMonths={availableMonths}
                      onFilterChange={setDateFilter}
                      minDate={dateRange?.min}
                      maxDate={dateRange?.max}
                    />
                  )}

                  {/* 統計ビュー */}
                  {!showMediaAnalytics && !showResponseAnalytics && selectedColumn && filteredData && (
                    <StatsView data={filteredData} selectedColumn={selectedColumn} />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
