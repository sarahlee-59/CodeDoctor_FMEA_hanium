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
      
      await this.generateCoverPage();
      this.generateTableOfContents();
      this.generateGeneralInfoPage();
      this.generateFMEASummaryPage();
      this.generateProcessSummaryPage();
      this.generateResidualRiskPage();
      this.generateRecommendationsPage();
      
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
    
  }

  // 3. 일반 정보 페이지
  private generateGeneralInfoPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(18);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('1. General Information', 20, 25);
    
    // 모든 정보를 하나의 통합 테이블로 구성
    const allInfoData = [
      ['Project Name', this.config.riskGroup?.name || 'N/A'],
      ['Description', this.config.riskGroup?.description || 'N/A'],
      ['Status', this.config.riskGroup?.status?.toUpperCase() || 'N/A'],
      ['Version', `v${this.config.riskGroup?.version || 1}`],
      ['Risk Count', this.config.riskGroup?.riskCount?.toString() || '0'],
      ['Patients Per Year', this.config.riskGroup?.patientsPerYear?.toLocaleString() || '1,000'],
      ['Analysis Period', `${this.config.riskGroup?.period || 12} months`],
      ['Currency', this.config.riskGroup?.currency || 'USD'],
      ['Next Due Date', this.config.riskGroup?.nextDueDate || 'N/A'],
      ['Final Goal', this.config.riskGroup?.finalGoal || 'N/A'],
      ['Created Date', this.config.riskGroup?.createdAt ? new Date(this.config.riskGroup.createdAt).toLocaleDateString() : 'N/A'],
      ['Last Updated', this.config.riskGroup?.updatedAt ? new Date(this.config.riskGroup.updatedAt).toLocaleDateString() : 'N/A'],
      ['Created By', this.config.riskGroup?.createdBy || 'N/A'],
      ['Last Modified By', this.config.riskGroup?.lastModifiedBy || 'N/A']
    ];
    
    autoTable(this.pdf, {
      head: [['Field', 'Value']],
      body: allInfoData,
      startY: 40,
      margin: { left: 20, right: 20 },
      headStyles: { 
        fillColor: [71, 85, 105],
        fontSize: 10,
        cellPadding: 3
      },
      bodyStyles: { 
        textColor: [30, 41, 59],
        fontSize: 9,
        cellPadding: 3
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 60 },
        1: { cellWidth: 120 }
      },
      tableWidth: 'auto',
      showHead: 'everyPage'
    });
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
  }

  // 4. FMEA 요약 통계 페이지 (웹 페이지와 동일한 구조)
  private generateFMEASummaryPage(): void {
    this.pdf.addPage();
    this.pdf.setFontSize(20);
    this.pdf.setTextColor(30, 41, 59);
    this.pdf.text('2. FMEA Table Summary Statistics', 20, 30);
    
    // 1. Residual Risk Matrix (전체 너비)
    this.pdf.setFontSize(14);
    this.pdf.setTextColor(71, 85, 105);
    this.pdf.text('Residual Risk Matrix', 20, 50);
    
    // Residual Risk Matrix 테이블 생성 (색상 포함)
    const severityLabels = ['Negligible (1)', 'Minor (2)', 'Moderate (3)', 'Critical (4)', 'Catastrophic (5)'];
    const probabilityLabels = ['Frequent (5)', 'Probable (4)', 'Occasional (3)', 'Remote (2)', 'Improbable (1)'];
    
    // Acceptable 영역 정의 (웹과 동일)
    const isAcceptable = (prob: number, sev: number) => {
      return (prob === 1 && sev <= 4) || (prob === 2 && sev <= 3) || (prob === 3 && sev <= 2) || (prob === 4 && sev === 1);
    };
    
    // 헤더 행 생성
    const headerRow = ['Probability', ...severityLabels];
    
    // 데이터 행 생성
    const matrixData = [headerRow];
    [5, 4, 3, 2, 1].forEach((prob, probIndex) => {
      const row = [probabilityLabels[probIndex]];
      [1, 2, 3, 4, 5].forEach(sev => {
        const cellData = this.config.residualRiskMatrix.find(item => item.probability === prob && item.severity === sev);
        const count = cellData ? cellData.count : 0;
        const rpnRange = `${prob * sev * 1}-${prob * sev * 10}`;
        row.push(count > 0 ? `${count}\n(RPN ${rpnRange})` : `-\n(RPN ${rpnRange})`);
      });
      matrixData.push(row);
    });
    
    autoTable(this.pdf, {
      body: matrixData,
      startY: 60,
      margin: { left: 20, right: 20 },
      headStyles: { 
        fillColor: [71, 85, 105],
        textColor: [255, 255, 255],
        fontSize: 8
      },
      bodyStyles: { 
        textColor: [30, 41, 59],
        fontSize: 7,
        cellPadding: 2
      },
      columnStyles: {
        0: { cellWidth: 30, halign: 'center' },
        1: { cellWidth: 25, halign: 'center' },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
        5: { cellWidth: 25, halign: 'center' }
      },
      tableWidth: 'auto',
      didParseCell: (data) => {
        // 헤더 행은 건드리지 않음
        if (data.row.index === 0) return;
        
        // Probability 컬럼 (첫 번째 컬럼)은 건드리지 않음
        if (data.column.index === 0) return;
        
        // Severity 컬럼들에 색상 적용
        const prob = 6 - data.row.index; // 5, 4, 3, 2, 1
        const sev = data.column.index; // 1, 2, 3, 4, 5
        
        if (isAcceptable(prob, sev)) {
          // Acceptable 영역 - 초록색
          data.cell.styles.fillColor = [34, 197, 94]; // green-500
          data.cell.styles.textColor = [255, 255, 255]; // 흰색 텍스트
        } else {
          // Unacceptable 영역 - 빨간색
          data.cell.styles.fillColor = [239, 68, 68]; // red-500
          data.cell.styles.textColor = [255, 255, 255]; // 흰색 텍스트
        }
      }
    });
    
    // 2. FMEA Summary Statistics (Matrix 아래, 컴팩트하게)
    this.pdf.setFontSize(12);
    this.pdf.setTextColor(71, 85, 105);
    this.pdf.text('FMEA Summary Statistics', 20, 120);
    
    // 요약 통계 카드들 (컴팩트한 2행 3열 + 3열 배치)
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
    
    // 첫 번째 행: 6개 카드 (3x2 그리드)
    const firstRowData = [
      ['Total', totalFailureModes.toString()],
      ['High Risk', highRiskCount.toString()],
      ['Medium Risk', mediumRiskCount.toString()],
      ['Low Risk', lowRiskCount.toString()],
      ['Acceptable', this.config.residualRiskSummary.acceptable.toString()],
      ['Unacceptable', this.config.residualRiskSummary.unacceptable.toString()]
    ];
    
    autoTable(this.pdf, {
      head: [['Category', 'Count', 'Category', 'Count', 'Category', 'Count']],
      body: [
        [firstRowData[0][0], firstRowData[0][1], firstRowData[1][0], firstRowData[1][1], firstRowData[2][0], firstRowData[2][1]],
        [firstRowData[3][0], firstRowData[3][1], firstRowData[4][0], firstRowData[4][1], firstRowData[5][0], firstRowData[5][1]]
      ],
      startY: 130,
      margin: { left: 20, right: 20 },
      headStyles: { 
        fillColor: [71, 85, 105],
        textColor: [255, 255, 255],
        fontSize: 8
      },
      bodyStyles: { 
        textColor: [30, 41, 59],
        fontSize: 9,
        fontStyle: 'bold',
        cellPadding: 2
      },
      columnStyles: {
        0: { cellWidth: 25, halign: 'center' },
        1: { cellWidth: 15, halign: 'center' },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: 15, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
        5: { cellWidth: 15, halign: 'center' }
      },
      tableWidth: 'auto',
      didParseCell: (data) => {
        // 헤더는 건드리지 않음
        if (data.row.index === 0) return;
        
        const category = Array.isArray(data.cell.raw) ? data.cell.raw[0] : '';
        
        switch (category) {
          case 'Total':
            data.cell.styles.fillColor = [51, 65, 85]; // slate-700
            data.cell.styles.textColor = [255, 255, 255]; // white
            break;
          case 'High Risk':
            data.cell.styles.fillColor = [127, 29, 29]; // red-900
            data.cell.styles.textColor = [252, 165, 165]; // red-300
            break;
          case 'Medium Risk':
            data.cell.styles.fillColor = [133, 77, 14]; // yellow-900
            data.cell.styles.textColor = [252, 211, 77]; // yellow-300
            break;
          case 'Low Risk':
            data.cell.styles.fillColor = [20, 83, 45]; // green-900
            data.cell.styles.textColor = [134, 239, 172]; // green-300
            break;
          case 'Acceptable':
            data.cell.styles.fillColor = [20, 83, 45]; // green-900
            data.cell.styles.textColor = [134, 239, 172]; // green-300
            break;
          case 'Unacceptable':
            data.cell.styles.fillColor = [127, 29, 29]; // red-900
            data.cell.styles.textColor = [252, 165, 165]; // red-300
            break;
          default:
            data.cell.styles.fillColor = [51, 65, 85]; // slate-700
            data.cell.styles.textColor = [255, 255, 255]; // white
        }
      }
    });
    
    
    // 하단 텍스트 추가
    this.addPageFooter();
    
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
        this.pdf.setFont('helvetica', 'normal');
        this.pdf.setFontSize(12);
        this.pdf.setTextColor(30, 41, 59);
      }
      
      // 아이템 타입에 따른 아이콘과 색상 (텍스트 기반)
      let icon = '';
      let textColor = [30, 41, 59]; // 기본 색상
      
      if (item.isFolder) {
        if (level === 0) {
          icon = '[MAJOR]'; // Major Process
          textColor = [59, 130, 246]; // 파란색
        } else if (level === 1) {
          icon = '[STEP]'; // Process Step
          textColor = [34, 197, 94]; // 초록색
        } else {
          icon = '[SUB]'; // Sub Step
          textColor = [234, 179, 8]; // 노란색
        }
      } else {
        icon = '[FAIL]'; // Failure Mode
        textColor = [239, 68, 68]; // 빨간색
      }
      
      // 아이콘과 이름 표시 (폰트 안정성을 위해 기본 폰트 사용)
      this.pdf.setFont('helvetica', 'normal');
      this.pdf.setFontSize(10);
      this.pdf.setTextColor(textColor[0], textColor[1], textColor[2]);
      
      // 제목이 너무 길면 줄바꿈 처리
      const maxWidth = 250; // 최대 너비 설정
      const text = `${icon} ${item.name}`;
      
      // 텍스트가 최대 너비를 초과하면 줄바꿈
      if (this.pdf.getTextWidth(text) > maxWidth) {
        const words = text.split(' ');
        let currentLine = '';
        let lineY = currentY;
        
        for (let i = 0; i < words.length; i++) {
          const testLine = currentLine + (currentLine ? ' ' : '') + words[i];
          if (this.pdf.getTextWidth(testLine) > maxWidth && currentLine) {
            this.pdf.text(currentLine, leftMargin, lineY);
            currentLine = words[i];
            lineY += lineHeight;
            
            // 페이지 넘침 체크 (줄바꿈 시)
            if (lineY > 180) {
              this.pdf.addPage();
              lineY = 30;
              this.pdf.setFont('helvetica', 'normal');
              this.pdf.setFontSize(10);
              this.pdf.setTextColor(textColor[0], textColor[1], textColor[2]);
            }
          } else {
            currentLine = testLine;
          }
        }
        
        if (currentLine) {
          this.pdf.text(currentLine, leftMargin, lineY);
          currentY = lineY;
        }
      } else {
        this.pdf.text(text, leftMargin, currentY);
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
    
  }

  // PDF 다운로드
  download(fileName?: string): void {
    const defaultFileName = `FMEA_Report_${this.config.riskGroup?.name || 'Risk'}_${new Date().toISOString().split('T')[0]}.pdf`;
    this.pdf.save(fileName || defaultFileName);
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
