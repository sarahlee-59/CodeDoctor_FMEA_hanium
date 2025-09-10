/**
 * ProcessTreeExportManager - Process Tree 다이어그램의 PNG Export 기능을 담당
 */
export class ProcessTreeExportManager {
  async exportToPNG(
    svgElement: SVGSVGElement,
    filename: string,
    svgWidth: number,
    svgHeight: number
  ): Promise<void> {
    await this.waitForFonts();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const clonedSvg = this.prepareSVGForExport(svgElement, svgWidth, svgHeight);
    const svgBlob = this.svgToBlob(clonedSvg);
    const image = await this.blobToImage(svgBlob);
    const pngDataUrl = await this.imageToPNG(image, svgWidth, svgHeight);
    this.downloadPNG(pngDataUrl, filename);
  }

  private async waitForFonts(): Promise<void> {
    const docWithFonts = document as unknown as { fonts?: { ready?: Promise<void> } };
    if (docWithFonts.fonts?.ready) {
      await docWithFonts.fonts.ready;
    }
  }

  private prepareSVGForExport(svgElement: SVGSVGElement, svgWidth: number, svgHeight: number): SVGSVGElement {
    const cloned = svgElement.cloneNode(true) as SVGSVGElement;
    cloned.setAttribute('width', String(svgWidth));
    cloned.setAttribute('height', String(svgHeight));
    const outerG = cloned.querySelector('g[transform]');
    if (outerG) {
      outerG.setAttribute('transform', 'translate(0,0) scale(1)');
    }
    return cloned;
  }

  private svgToBlob(svgElement: SVGSVGElement): Blob {
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  }

  private async blobToImage(blob: Blob): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('SVG image load failed')); };
      img.src = url;
    });
  }

  private async imageToPNG(image: HTMLImageElement, svgWidth: number, svgHeight: number): Promise<string> {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const bleed = 8;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((svgWidth + bleed * 2) * dpr);
    canvas.height = Math.ceil((svgHeight + bleed * 2) * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context not available');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, bleed, bleed);
    ctx.drawImage(image, 0, 0);
    return canvas.toDataURL('image/png');
  }

  private downloadPNG(pngDataUrl: string, filename: string): void {
    const a = document.createElement('a');
    a.href = pngDataUrl;
    a.download = `${filename}.png`;
    a.click();
  }

  validateScale(scale: number): boolean {
    return scale >= 0.25 && scale <= 3.5;
  }

  getScaleLimits() {
    return { min: 0.25, max: 3.5 };
  }
}


