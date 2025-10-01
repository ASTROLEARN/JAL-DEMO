import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Add TypeScript declaration for jsPDF autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
    lastAutoTable: { finalY: number };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { format, sampleIds } = body;

    if (!format || !['csv', 'pdf'].includes(format)) {
      return NextResponse.json({ 
        error: 'Invalid format. Must be csv or pdf' 
      }, { status: 400 });
    }

    // Get samples to export
    const whereClause = sampleIds && sampleIds.length > 0 
      ? { id: { in: sampleIds } }
      : {};

    const samples = await db.groundwaterSample.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (samples.length === 0) {
      return NextResponse.json({ 
        error: 'No samples found to export' 
      }, { status: 404 });
    }

    if (format === 'csv') {
      // Generate CSV
      const headers = [
        'SampleID', 'Location', 'Latitude', 'Longitude',
        'As (mg/L)', 'Cd (mg/L)', 'Cr (mg/L)', 'Pb (mg/L)', 
        'Hg (mg/L)', 'Ni (mg/L)', 'Cu (mg/L)', 'Zn (mg/L)',
        'HPI', 'HPI Category', 'HEI', 'HEI Category', 
        'CD', 'CD Category', 'NPI', 'NPI Category', 'Created At'
      ];

      const csvRows = [
        headers.join(','),
        ...samples.map(sample => [
          sample.sampleId,
          `"${sample.location}"`,
          sample.latitude,
          sample.longitude,
          sample.arsenic,
          sample.cadmium,
          sample.chromium,
          sample.lead,
          sample.mercury,
          sample.nickel,
          sample.copper,
          sample.zinc,
          sample.hpi || 0,
          sample.hpiCategory || '',
          sample.hei || 0,
          sample.heiCategory || '',
          sample.cd || 0,
          sample.cdCategory || '',
          sample.npi || 0,
          sample.npiCategory || '',
          sample.createdAt.toISOString()
        ].join(','))
      ];

      const csvContent = csvRows.join('\n');

      return new NextResponse(csvContent, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="hmpi_results_${new Date().toISOString().split('T')[0]}.csv"`
        }
      });

    } else if (format === 'pdf') {
      // Generate Enhanced PDF with proper formatting
      const doc = new jsPDF();
      
      // Set font to support UTF-8 (limited support in jsPDF, but we'll use standard fonts)
      doc.setFont('helvetica');
      
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let currentY = 20;
      
      // Helper function to add new page if needed
      const checkPageBreak = (requiredHeight: number) => {
        if (currentY + requiredHeight > pageHeight - 20) {
          doc.addPage();
          currentY = 20;
        }
      };
      
      // Title Section
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('Heavy Metal Pollution Analysis Report', pageWidth / 2, currentY, { align: 'center' });
      currentY += 15;
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, pageWidth / 2, currentY, { align: 'center' });
      currentY += 10;
      
      // Executive Summary Box
      checkPageBreak(40);
      doc.setDrawColor(59, 130, 246); // Blue border
      doc.setFillColor(240, 249, 255); // Light blue background
      doc.roundedRect(15, currentY, pageWidth - 30, 35, 3, 3, 'FD');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('Executive Summary', 20, currentY + 10);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      
      const cleanCount = samples.filter(s => s.hpiCategory === 'Clean').length;
      const moderateCount = samples.filter(s => s.hpiCategory === 'Moderate').length;
      const highCount = samples.filter(s => s.hpiCategory === 'High').length;
      
      doc.text(`• Total Samples Analyzed: ${samples.length}`, 20, currentY + 18);
      doc.text(`• Clean Sites: ${cleanCount} (${((cleanCount/samples.length)*100).toFixed(1)}%)`, 20, currentY + 24);
      doc.text(`• Moderate Pollution: ${moderateCount} (${((moderateCount/samples.length)*100).toFixed(1)}%)`, 20, currentY + 30);
      doc.text(`• High Pollution: ${highCount} (${((highCount/samples.length)*100).toFixed(1)}%)`, 20, currentY + 36);
      
      currentY += 45;
      
      // Add chart image if provided in the request
      if (body.chartImage) {
        checkPageBreak(130);
        
        try {
          // Chart Section
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(14);
          doc.text('Location Pollution Trends', pageWidth / 2, currentY, { align: 'center' });
          currentY += 10;
          
          // Add chart image
          const chartWidth = pageWidth - 40;
          const chartHeight = 100;
          doc.addImage(body.chartImage, 'PNG', 20, currentY, chartWidth, chartHeight);
          currentY += chartHeight + 15;
          
        } catch (error) {
          console.error('Failed to add chart to PDF:', error);
          currentY += 10;
        }
      }
      
      // Detailed Results Table
      checkPageBreak(30);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Detailed Sample Analysis', 20, currentY);
      currentY += 10;
      
      // Prepare table data
      const tableData = samples.map((sample, index) => [
        index + 1,
        sample.sampleId,
        sample.location,
        `${sample.latitude.toFixed(4)}`,
        `${sample.longitude.toFixed(4)}`,
        sample.hpi ? sample.hpi.toFixed(2) : 'N/A',
        sample.hpiCategory || 'N/A',
        sample.hei ? sample.hei.toFixed(2) : 'N/A',
        sample.heiCategory || 'N/A',
        sample.cd ? sample.cd.toFixed(2) : 'N/A',
        sample.cdCategory || 'N/A'
      ]);
      
      // Add table using autoTable
      doc.autoTable({
        head: [['#', 'Sample ID', 'Location', 'Lat', 'Lng', 'HPI', 'HPI Level', 'HEI', 'HEI Level', 'CD', 'CD Level']],
        body: tableData,
        startY: currentY,
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        columnStyles: {
          0: { cellWidth: 15 }, // #
          1: { cellWidth: 25 }, // Sample ID
          2: { cellWidth: 40 }, // Location
          3: { cellWidth: 25 }, // Lat
          4: { cellWidth: 25 }, // Lng
          5: { cellWidth: 20 }, // HPI
          6: { cellWidth: 20 }, // HPI Level
          7: { cellWidth: 20 }, // HEI
          8: { cellWidth: 20 }, // HEI Level
          9: { cellWidth: 20 }, // CD
          10: { cellWidth: 20 } // CD Level
        },
        margin: { left: 15, right: 15 },
        didDrawCell: (data: any) => {
          // Color code the HPI Level column
          if (data.column.index === 6 && data.row.section === 'body') {
            const cellText = data.cell.raw;
            if (cellText === 'Clean') {
              doc.setFillColor(220, 252, 231); // Green
            } else if (cellText === 'Moderate') {
              doc.setFillColor(254, 249, 195); // Yellow
            } else if (cellText === 'High') {
              doc.setFillColor(254, 226, 226); // Red
            }
            doc.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, 'F');
          }
        }
      });
      
      currentY = doc.lastAutoTable.finalY + 15;
      
      // Add metal concentrations table if space allows
      checkPageBreak(30);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Heavy Metal Concentrations (mg/L)', 20, currentY);
      currentY += 10;
      
      const metalData = samples.map((sample, index) => [
        index + 1,
        sample.sampleId,
        sample.arsenic?.toFixed(3) || 'N/A',
        sample.cadmium?.toFixed(3) || 'N/A',
        sample.chromium?.toFixed(3) || 'N/A',
        sample.lead?.toFixed(3) || 'N/A',
        sample.mercury?.toFixed(4) || 'N/A',
        sample.nickel?.toFixed(2) || 'N/A',
        sample.copper?.toFixed(2) || 'N/A',
        sample.zinc?.toFixed(2) || 'N/A'
      ]);
      
      doc.autoTable({
        head: [['#', 'Sample ID', 'As', 'Cd', 'Cr', 'Pb', 'Hg', 'Ni', 'Cu', 'Zn']],
        body: metalData,
        startY: currentY,
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [34, 197, 94], // Green header for metals
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        margin: { left: 15, right: 15 },
      });
      
      // Footer
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        doc.text('Generated by Heavy Metal Pollution Analysis System', pageWidth / 2, pageHeight - 5, { align: 'center' });
      }
      
      const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
      
      return new NextResponse(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="heavy_metal_analysis_${new Date().toISOString().split('T')[0]}.pdf"`
        }
      });
    }

  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ 
      error: 'Internal server error during export' 
    }, { status: 500 });
  }
}