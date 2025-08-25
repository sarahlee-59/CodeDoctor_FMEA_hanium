import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { RiskGroup } from '../../entities/riskGroup';
import type { FlatItem } from '../../entities/flatItem';
import type { FMEAItem } from '../../entities/fmeaData';

interface PDFGeneratorConfig {
  riskGroup: RiskGroup;
  flatItems: FlatItem[];
  fmeaItems: FMEAItem[];
  residualRiskMatrix: any[];
  residualRiskSummary: { acceptable: number; unacceptable: number };
  creatorName?: string; // 생성자 이름 추가
  logoImage?: string; // 로고 이미지 (base64 또는 URL)
}

export class FMEAPDFGenerator {
  private pdf: jsPDF;
  private config: PDFGeneratorConfig;

  constructor(config: PDFGeneratorConfig) {
    this.config = config;
    this.pdf = new jsPDF('l', 'mm', 'a4'); // Landscape (가로 방향)
  }

  // PDF 생성 메인 함수
  async generate(): Promise<jsPDF> {
    try {
      console.log('템플릿 기반 PDF 생성 시작...');
      
      await this.generateCoverPage();
      this.generateTableOfContents();
      this.generateGeneralInfoPage();
      this.generateFMEASummaryPage();
      this.generateProcessSummaryPage();
      this.generateResidualRiskPage();
      this.generateRecommendationsPage();
      
      console.log('템플릿 기반 PDF 생성 완료 - 총 7페이지');
      return this.pdf;
    } catch (error) {
      console.error('PDF 생성 중 오류:', error);
      throw error;
    }
  }

  // 1. 표지 페이지
  private async generateCoverPage(): Promise<void> {
    // 로고 이미지 추가 (좌측 상단)
    try {
      const logoBase64 = await this.loadLogoImage();
      if (logoBase64) {
        // 로고 크기: 가로 65mm, 세로 14mm
        this.pdf.addImage(logoBase64, 'PNG', 20, 20, 65, 14);
        console.log('로고 이미지 추가 완료 (65x14mm)');
      } else {
        this.addDefaultLogo();
      }
    } catch (error) {
      console.warn('로고 이미지 로드 실패, 기본 텍스트로 대체:', error);
      this.addDefaultLogo();
    }
    
    this.pdf.setFontSize(28);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('FMEA Risk Analysis Report', 148.5, 90, { align: 'center' });
    
    this.pdf.setFontSize(18);
    this.pdf.setTextColor(71, 85, 105);
    this.pdf.text(`Risk Group: ${this.config.riskGroup?.name || 'Unknown'}`, 148.5, 120, { align: 'center' });
    
    // 하단 텍스트들 (모두 같은 높이)
    const bottomY = 190;
    this.pdf.setFontSize(10);
    this.pdf.setTextColor(71, 85, 105);
    
    // Creator (좌측 하단)
    this.pdf.text(`Creator: ${this.config.creatorName || 'Unknown'}`, 20, bottomY);
    
    // Generated (우측 하단)
    this.pdf.text(`Generated: ${new Date().toLocaleDateString()}`, 270, bottomY, { align: 'right' });
    
    // SafeRT FMEA System (중앙 하단)
    this.pdf.text('SafeRT FMEA System', 148.5, bottomY, { align: 'center' });
    
    console.log('표지 페이지 생성 완료');
  }

  // 2. 목차 페이지
  private generateTableOfContents(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('Table of Contents', 148.5, 30, { align: 'center' });
    
    const tocItems = [
      { title: '1. General Information', page: 3 },
      { title: '2. FMEA Summary Statistics', page: 4 },
      { title: '3. Major Process Summary', page: 5 },
      { title: '4. Residual Risk Analysis', page: 6 },
      { title: '5. Recommendations and Actions', page: 7 }
    ];
    
    let startY = 60;
    tocItems.forEach((item, index) => {
      const y = startY + (index * 15);
      
      // 제목 (왼쪽 정렬)
      this.pdf.setFontSize(14);
      this.pdf.setTextColor(30, 41, 59);
      this.pdf.text(item.title, 20, y);
      
      // 페이지 번호 (오른쪽 정렬)
      this.pdf.text(item.page.toString(), 270, y);
      
      // 점선 연결 (간단한 점들로 표현)
      const titleWidth = this.pdf.getTextWidth(item.title);
      const pageWidth = this.pdf.getTextWidth(item.page.toString());
      const dotsStart = 20 + titleWidth + 10;
      const dotsEnd = 270 - pageWidth - 10;
      
      // 점들을 그리기
      for (let x = dotsStart; x < dotsEnd; x += 3) {
        this.pdf.text('.', x, y);
      }
    });
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
    console.log('목차 페이지 생성 완료');
  }

  // 3. 일반 정보 페이지
  private generateGeneralInfoPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('1. General Information', 20, 30);
    
    const generalInfoData = [
      ['Risk Name', this.config.riskGroup?.name || 'N/A'],
      ['Created Date', 'N/A'],
      ['Last Updated', this.config.riskGroup?.updatedAt || 'N/A'],
      ['Patients Per Year', '1000'],
      ['Analysis Period', '1 year'],
      ['Currency', '$'],
      ['Description', this.config.riskGroup?.description || 'N/A']
    ];
    
    autoTable(this.pdf, {
      head: [['Field', 'Value']],
      body: generalInfoData,
      startY: 40,
      margin: { left: 20, right: 20 },
      headStyles: { fillColor: [71, 85, 105] },
      bodyStyles: { textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
    console.log('일반 정보 페이지 생성 완료');
  }

  // 4. FMEA 요약 통계 페이지 (웹 페이지와 동일한 구조)
  private generateFMEASummaryPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('2. FMEA Table Summary Statistics', 20, 30);
    
    // 1. 상단 요약 카드들 (웹 페이지와 동일한 구조)
    const failureModeItems = this.config.flatItems.filter(item => 
      item.level === 2 && 
      !item.isFolder && 
      this.config.fmeaItems.some(fmea => fmea.flatItemId === item.id)
    );
    
    const totalFailureModes = failureModeItems.length;
    const highRiskCount = failureModeItems.filter(item => {
      const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
      return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 100;
    }).length;
    const mediumRiskCount = failureModeItems.filter(item => {
      const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
      return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 50 && (Number(fmeaItem.avgRPN) || 0) < 100;
    }).length;
    const lowRiskCount = failureModeItems.filter(item => {
      const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
      return fmeaItem && (Number(fmeaItem.avgRPN) || 0) < 50;
    }).length;
    
    // 요약 카드 테이블
    const summaryCardsData = [
      ['Total Failure Modes', totalFailureModes.toString()],
      ['High Risk', highRiskCount.toString()],
      ['Medium Risk', mediumRiskCount.toString()],
      ['Low Risk', lowRiskCount.toString()]
    ];
    
    autoTable(this.pdf, {
      head: [['Category', 'Count']],
      body: summaryCardsData,
      startY: 40,
      margin: { left: 20, right: 20 },
      headStyles: { 
        fillColor: [71, 85, 105],
        textColor: [255, 255, 255],
        fontSize: 12
      },
      bodyStyles: { 
        textColor: [30, 41, 59],
        fontSize: 14,
        fontStyle: 'bold'
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 100, halign: 'center' },
        1: { cellWidth: 50, halign: 'center' }
      }
    });
    
    // 2. Major Process별 상세 테이블 (웹 페이지와 동일한 구조)
    const majorProcesses = this.config.flatItems.filter(item => item.level === 0 && item.isFolder);
    const processSummaryData = majorProcesses.map(process => {
      const steps = this.config.flatItems.filter(step => 
        step.level === 1 && 
        step.isFolder && 
        step.parentId === process.id
      );
      
      const failureModes = this.config.flatItems.filter(item => 
        item.level === 2 && 
        !item.isFolder && 
        steps.some(step => item.parentId === step.id) &&
        this.config.fmeaItems.some(fmea => fmea.flatItemId === item.id)
      );
      
      // 각 Major Process별로 High/Medium/Low Risk 개수 계산
      const highRisk = failureModes.filter(item => {
        const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
        return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 100;
      }).length;
      
      const mediumRisk = failureModes.filter(item => {
        const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
        return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 50 && (Number(fmeaItem.avgRPN) || 0) < 100;
      }).length;
      
      const lowRisk = failureModes.filter(item => {
        const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
        return fmeaItem && (Number(fmeaItem.avgRPN) || 0) < 50;
      }).length;
      
      // 평균 RPN 계산
      const avgRPN = failureModes.length > 0 ? 
        failureModes.reduce((sum, item) => {
          const fmeaItem = this.config.fmeaItems.find(fmea => fmea.flatItemId === item.id);
          return sum + (Number(fmeaItem?.avgRPN) || 0);
        }, 0) / failureModes.length : 0;
      
      return [
        process.name,
        failureModes.length.toString(),
        highRisk.toString(),
        mediumRisk.toString(),
        lowRisk.toString(),
        avgRPN.toFixed(0)
      ];
    });
    
    // 상세 테이블 제목
    this.pdf.setFontSize(16);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('Major Process Risk Analysis', 20, 120);
    
    autoTable(this.pdf, {
      head: [['Major Process', 'Failure Modes', 'High Risk', 'Medium Risk', 'Low Risk', 'Avg RPN']],
      body: processSummaryData,
      startY: 130,
      margin: { left: 20, right: 20 },
      headStyles: { 
        fillColor: [71, 85, 105],
        textColor: [255, 255, 255],
        fontSize: 10
      },
      bodyStyles: { 
        textColor: [30, 41, 59],
        fontSize: 9
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 60 }, // Major Process
        1: { cellWidth: 25, halign: 'center' }, // Failure Modes
        2: { cellWidth: 25, halign: 'center' }, // High Risk
        3: { cellWidth: 25, halign: 'center' }, // Medium Risk
        4: { cellWidth: 25, halign: 'center' }, // Low Risk
        5: { cellWidth: 25, halign: 'center' }  // Avg RPN
      }
    });
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
    console.log('FMEA 테이블 요약 통계 페이지 생성 완료');
  }

  // 5. Process Map Hierarchy 페이지
  private generateProcessSummaryPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('3. Process Map Hierarchy', 20, 30);
    
    // 계층구조 데이터 생성
    const buildHierarchy = (items: FlatItem[], parentId: string | null = null): any[] => {
      return items
        .filter(item => item.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .map(item => ({
          ...item,
          children: buildHierarchy(items, item.id)
        }));
    };
    
    const hierarchicalData = buildHierarchy(this.config.flatItems);
    
    // 계층구조를 PDF에 렌더링
    this.renderProcessHierarchy(hierarchicalData, 40);
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
    console.log('Process Map Hierarchy 페이지 생성 완료');
  }

  // Process Map 계층구조 렌더링
  private renderProcessHierarchy(items: any[], startY: number, level: number = 0): number {
    let currentY = startY;
    const leftMargin = 20 + (level * 8); // 레벨별 들여쓰기
    const lineHeight = 8; // 줄 간격
    
    items.forEach((item) => {
      // 페이지 넘침 체크
      if (currentY > 180) {
        this.pdf.addPage();
        currentY = 30;
        this.pdf.setFontSize(12);
        this.pdf.setTextColor(30, 41, 59);
      }
      
      // 아이템 타입에 따른 아이콘과 색상
      let icon = '';
      let textColor = [30, 41, 59]; // 기본 색상
      
      if (item.isFolder) {
        if (level === 0) {
          icon = '📁'; // Major Process
          textColor = [59, 130, 246]; // 파란색
        } else if (level === 1) {
          icon = '📂'; // Process Step
          textColor = [34, 197, 94]; // 초록색
        } else {
          icon = '📁'; // Sub Step
          textColor = [234, 179, 8]; // 노란색
        }
      } else {
        icon = '📄'; // Failure Mode
        textColor = [239, 68, 68]; // 빨간색
      }
      
      // 아이콘과 이름 표시
      this.pdf.setFontSize(10);
      this.pdf.setTextColor(textColor[0], textColor[1], textColor[2]);
      this.pdf.text(`${icon} ${item.name}`, leftMargin, currentY);
      
      // 추가 정보 표시 (우측)
      const rightMargin = 270;
      this.pdf.setFontSize(8);
      this.pdf.setTextColor(71, 85, 105);
      
      if (item.isFolder && item.children && item.children.length > 0) {
        this.pdf.text(`${item.children.length} items`, rightMargin, currentY, { align: 'right' });
      } else if (!item.isFolder) {
        this.pdf.text('Failure Mode', rightMargin, currentY, { align: 'right' });
      }
      
      currentY += lineHeight;
      
      // 자식 아이템들 렌더링 (재귀)
      if (item.children && item.children.length > 0) {
        currentY = this.renderProcessHierarchy(item.children, currentY, level + 1);
      }
    });
    
    return currentY;
  }

  // 6. 잔여 위험 분석 페이지
  private generateResidualRiskPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('4. Residual Risk Analysis', 20, 30);
    
    const residualRiskData = [
      ['Acceptable Risks', this.config.residualRiskSummary.acceptable.toString()],
      ['Unacceptable Risks', this.config.residualRiskSummary.unacceptable.toString()],
      ['Total Matrix Cells', this.config.residualRiskMatrix.length.toString()]
    ];
    
    autoTable(this.pdf, {
      head: [['Risk Category', 'Count']],
      body: residualRiskData,
      startY: 40,
      margin: { left: 20, right: 20 },
      headStyles: { fillColor: [71, 85, 105] },
      bodyStyles: { textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
    console.log('잔여 위험 분석 페이지 생성 완료');
  }

  // 7. 권장사항 페이지
  private generateRecommendationsPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('5. Recommendations and Actions', 20, 30);
    
    const recommendationsData = [
      ['High Risk Items', 'Immediate attention required'],
      ['Medium Risk Items', 'Review and improvement needed'],
      ['Low Risk Items', 'Monitor and maintain controls'],
      ['General Actions', 'Regular review and training']
    ];
    
    autoTable(this.pdf, {
      head: [['Risk Level', 'Recommended Action']],
      body: recommendationsData,
      startY: 40,
      margin: { left: 20, right: 20 },
      headStyles: { fillColor: [71, 85, 105] },
      bodyStyles: { textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
    console.log('권장사항 페이지 생성 완료');
  }

  // PDF 다운로드
  download(fileName?: string): void {
    const defaultFileName = `FMEA_Report_${this.config.riskGroup?.name || 'Risk'}_${new Date().toISOString().split('T')[0]}.pdf`;
    this.pdf.save(fileName || defaultFileName);
    console.log('PDF 다운로드 완료:', fileName || defaultFileName);
  }

  // 로고 이미지 로드 헬퍼 메서드
  private async loadLogoImage(): Promise<string | null> {
    try {
      // 1. 사용자 정의 로고가 있으면 사용
      if (this.config.logoImage) {
        return this.config.logoImage;
      }

      // 2. 검정색 로고 우선 시도 (PDF에 더 적합)
      const blackLogoPath = '/logo_black.png';
      let response = await fetch(blackLogoPath);
      
      if (response.ok) {
        const blob = await response.blob();
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      }
      
      // 3. 기존 로고 파일 로드 시도
      const logoPath = '/logo.png';
      response = await fetch(logoPath);
      
      if (response.ok) {
        const blob = await response.blob();
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      }
      
      return null;
    } catch (error) {
      console.warn('로고 이미지 로드 실패:', error);
      return null;
    }
  }

  // 기본 로고 텍스트 추가
  private addDefaultLogo(): void {
    this.pdf.setFontSize(16);
    this.pdf.setTextColor(71, 85, 105);
    this.pdf.text('SafeRT', 20, 35);
  }

  // 모든 페이지 하단에 공통 텍스트 추가
  private addPageFooter(): void {
    const pageHeight = 210; // A4 가로 방향 높이
    const footerY = pageHeight - 20; // 하단에서 20mm 위
    
    this.pdf.setFontSize(10);
    this.pdf.setTextColor(71, 85, 105);
    
    // Creator (좌측 하단)
    this.pdf.text(`Creator: ${this.config.creatorName || 'Unknown'}`, 20, footerY);
    
    // SafeRT FMEA System (중앙 하단)
    this.pdf.text('SafeRT FMEA System', 148.5, footerY, { align: 'center' });
    
    // Generated (우측 하단)
    this.pdf.text(`Generated: ${new Date().toLocaleDateString()}`, 270, footerY, { align: 'right' });
  }
}

// 편의 함수
export const generateFMEAPDF = async (config: PDFGeneratorConfig): Promise<jsPDF> => {
  const generator = new FMEAPDFGenerator(config);
  return await generator.generate();
};

export const generateAndDownloadFMEAPDF = async (config: PDFGeneratorConfig, fileName?: string): Promise<void> => {
  const generator = new FMEAPDFGenerator(config);
  await generator.generate();
  generator.download(fileName);
};
