import { SpreadsheetData } from '../types/spreadsheet.types';
import { normalizeRentInData } from './rentNormalizer';

// スプレッドシートID（固定）
const SPREADSHEET_ID = '1Q-5OdrksGEg7rmxj-uxK_kcbREivBx8udFIf41R3rmA';

// シート名を省略すると、先頭のシートが対象になる
const RANGE = 'A:ZZ';

/** ログインし直すか、別のアカウントに切り替える必要があることを表す */
export class SheetsAccessError extends Error {}

/**
 * ログイン中のユーザーの権限で、Googleスプレッドシートのデータを取得
 */
export async function loadFromGoogleSheets(accessToken: string): Promise<SpreadsheetData> {
  try {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${RANGE}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (response.status === 401) {
      throw new SheetsAccessError('ログインの有効期限が切れました。もう一度ログインしてください');
    }
    if (response.status === 403 || response.status === 404) {
      throw new SheetsAccessError(
        'このアカウントでは回答シートを開けません。閲覧権限があるアカウントでログインしてください'
      );
    }
    if (!response.ok) {
      throw new Error(`スプレッドシートの読み込みに失敗しました: ${response.status}`);
    }

    const { values: lines = [] }: { values?: string[][] } = await response.json();

    if (lines.length < 2) {
      throw new Error('スプレッドシートにデータが見つかりません');
    }

    // ヘッダー行の解析
    let headers = lines[0].map(header => header.trim());

    if (headers.length === 0) {
      throw new Error('ヘッダーが見つかりません');
    }

    // 「希望家賃（管理費込）」を「希望家賃上限（管理費込）」に変更
    headers = headers.map(header => {
      if (header === '希望家賃(管理費込)') {
        return '希望家賃上限（管理費込）';
      }
      return header;
    });

    // データ行の解析
    const rows: Record<string, string | number>[] = [];

    for (let i = 1; i < lines.length; i++) {
      // 行末の空セルは省略されて返るため、足りない列は空文字で補う
      const values = lines[i];
      const isEmptyRow = values.every(value => value.trim() === '');
      if (isEmptyRow) continue;

      const row: Record<string, string | number> = {};
      headers.forEach((header, index) => {
        const value = (values[index] ?? '').trim();
        row[header] = value;
      });
      rows.push(row);
    }

    // 希望家賃カラムを正規化
    const normalizedRows = normalizeRentInData(rows, headers);

    const spreadsheetData: SpreadsheetData = {
      headers,
      rows: normalizedRows,
      fileName: '分析くん',
      uploadedAt: new Date(),
    };

    return spreadsheetData;
  } catch (error) {
    if (error instanceof SheetsAccessError) throw error;

    console.error('スプレッドシート読み込みエラー:', error);
    throw new Error(
      `スプレッドシートの読み込みに失敗しました: ${error instanceof Error ? error.message : '不明なエラー'}`
    );
  }
}
