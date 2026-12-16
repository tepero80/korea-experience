import {LANGUAGES, LANGUAGE_CODES, type Locale} from '../../lib/i18n';
import { messageReader } from '../../lib/message-reader';

const messages = {
  home: ['Home', '홈', 'ホーム', '首页', '首頁', 'Trang chủ', 'Beranda', 'หน้าหลัก'],
  plan: ['Plan your trip', '여행 계획', '旅行計画', '行程规划', '行程規劃', 'Lập kế hoạch', 'Rencana perjalanan', 'วางแผนเที่ยว'],
  destinations: ['Destinations', '여행지', '旅先', '目的地', '目的地', 'Điểm đến', 'Destinasi', 'จุดหมาย'],
  guides: ['Guides', '가이드', 'ガイド', '旅游指南', '旅遊指南', 'Cẩm nang', 'Panduan', 'คู่มือ'],
  tools: ['Tools', '여행 도구', '旅行ツール', '旅行工具', '旅行工具', 'Công cụ', 'Alat perjalanan', 'เครื่องมือวางแผน'],
  search: ['Search guides', '가이드 검색', 'ガイドを検索', '搜索指南', '搜尋指南', 'Tìm cẩm nang', 'Cari panduan', 'ค้นหาคู่มือ'],
  saved: ['Saved guides', '저장한 가이드', '保存したガイド', '已保存的指南', '已儲存的指南', 'Cẩm nang đã lưu', 'Panduan tersimpan', 'คู่มือที่บันทึกไว้'],
  account: ['My account', '내 계정', 'マイアカウント', '我的账户', '我的帳戶', 'Tài khoản của tôi', 'Akun saya', 'บัญชีของฉัน'],
  english: ['English', '영어', '英語', '英语', '英語', 'tiếng Anh', 'bahasa Inggris', 'ภาษาอังกฤษ'],
  language: ['Language', '언어', '言語', '语言', '語言', 'Ngôn ngữ', 'Bahasa', 'ภาษา'],
  menu: ['Menu', '메뉴', 'メニュー', '菜单', '選單', 'Menu', 'Menu', 'เมนู'],
  mainMenu: ['Main navigation', '주 메뉴', 'メインメニュー', '主菜单', '主選單', 'Điều hướng chính', 'Navigasi utama', 'เมนูหลัก'],
  breadcrumb: ['Breadcrumb', '현재 위치', '現在地', '当前位置', '目前位置', 'Vị trí hiện tại', 'Posisi saat ini', 'ตำแหน่งปัจจุบัน'],
} as const;

export function navCopy(locale: Locale) {
  return messageReader(messages, locale);
}

/** Cover both the narrow language code and the full label shown on larger screens. */
export function languageControlName(locale: Locale) {
  return navCopy(locale)('language') + ' ' + LANGUAGES[locale].label + ' · ' + LANGUAGE_CODES[locale];
}
