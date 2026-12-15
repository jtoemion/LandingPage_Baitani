# Responsive visual inspection

Production-mode app with synthetic mock data. Seven screen/role combinations × 15 widths (360–1440px); network idle, loaded fonts and decoded images before each capture. The same model as the builder inspected full-resolution slices; this is self-review, not independent review. Reports describe visible cutoffs and do not establish that all text or interactions pass. The UI has horizontal and vertical scroll regions; a separate 360px browser inspection confirmed overflow regions exist, not keyboard accessibility.


## dashboard

## Inspection summary

Opened **45 of 45 PNGs** across the 15 requested widths with image-capable read. **Uninspected: 0.** No files were edited.

The images are static crops, so they show content continuing beyond crop boundaries but cannot establish whether horizontal navigation is actually scrollable. “Cut off” below describes what is visible, not whether the content is inaccessible.

| Width | Opened | Findings |
|---:|---:|---|
| 360 | 4 | Header name is ellipsized; navigation is cut off on the right. Cards stack in one column; text wraps. No visible overlap. |
| 375 | 4 | Header name is ellipsized; navigation is cut off on the right. Single-column cards; no visible overlap. |
| 390 | 4 | Header name is ellipsized; navigation is cut off on the right. Single-column cards; no visible overlap. |
| 414 | 3 | Navigation is cut off on the right. Single-column cards; hero actions wrap into two rows. No visible overlap. |
| 430 | 3 | Navigation is cut off on the right. Single-column cards; hero actions wrap into two rows. No visible overlap. |
| 480 | 3 | Three navigation labels are visible; screenshots do not establish whether more lie off-screen. Single-column cards; no visible overlap. |
| 600 | 3 | Navigation label is cut off on the right. Single-column cards; no visible overlap. |
| 640 | 3 | Navigation label is cut off on the right. Two-column summary cards; several status badges are cramped and wrap onto two lines, but no clear overlap. |
| 768 | 3 | Navigation label is cut off on the right. Two-column cards fit; no visible overlap. |
| 820 | 3 | Visible navigation labels and two-column cards fit; no visible overlap. |
| 1024 | 3 | Hero title, demo badge, and action labels wrap within their areas; no visible overlap. |
| 1180 | 3 | Two-column summary cards and hero content fit; no visible overlap. |
| 1280 | 2 | Header subtitle is ellipsized. Four summary cards fit in a row; no visible overlap. |
| 1366 | 2 | Header subtitle is ellipsized. Four summary cards fit in a row; no visible overlap. |
| 1440 | 2 | Header subtitle is ellipsized. Four summary cards fit in a row; no visible overlap. |

Across widths, vertical content continues between successive image crops; a cut at a crop boundary is **not evidence of page clipping**. The screenshots also do not prove whether the page or navigation can be scrolled.

## member

Opened **15 of 15 PNGs**, one original image from each requested width directory, using image-capable read. **None were left uninspected.** No files were edited.

| Width | Findings in the image |
|---:|---|
| 360 | Header name is truncated with an ellipsis. Cards stack vertically; footer text wraps. No visible overlap. |
| 375 | Header name is truncated with an ellipsis. Cards stack; footer text wraps. No visible overlap. |
| 390 | Header name is truncated with an ellipsis. Cards stack; footer text wraps. No visible overlap. |
| 414 | Full header name is visible. Cards stack; footer text wraps. No visible clipping or overlap. |
| 430 | Full header name is visible. Cards stack; footer’s first line fits. No visible clipping or overlap. |
| 480 | Cards stack; header and footer fit. No visible clipping or overlap. |
| 600 | Cards stack; header and footer fit. No visible clipping or overlap. |
| 640 | Cards switch to three columns; their descriptions wrap. Header shows the profile name and subtitle. No visible clipping or overlap. |
| 768 | Three-column cards and full “Web Jemaat” label fit. No visible clipping or overlap. |
| 820 | Three-column layout fits. No visible clipping or overlap. |
| 1024 | Search field appears; header and three-column layout fit. No visible clipping or overlap. |
| 1180 | Header and three-column layout fit; dashboard description fits on one line. No visible clipping or overlap. |
| 1280 | Role banner and association label appear; layout fits. No visible clipping or overlap. |
| 1366 | Centered wide layout fits. No visible clipping or overlap. |
| 1440 | Centered wide layout fits. No visible clipping or overlap. |

**Clipping vs. scrolling:** The only visible text truncation is the ellipsized header name at 360–390 px. Wrapping in cards and footers is not clipping. These are static images: they show no visible overlap or content cut off at the image edges, but they cannot establish whether horizontal or vertical scrolling is possible or required in the live page.

## sensus

## Inspection

Opened **40 of 40 PNGs** across the 15 requested directories using image-capable reads. **Uninspected: none.** No files were edited.

The images show what is cut off in the captured position, but they do **not** establish whether the hidden content can be reached by horizontal scrolling. Vertical crop boundaries are not treated as defects: the subsequent images show the continuation.

| Width | Opened | Findings |
|---:|---:|---|
| 360 | 3 | Left navigation label is cut off; header title is ellipsized. Table content to the right of baptism status is outside the visible table area. |
| 375 | 3 | Left navigation label and header title are truncated. Phone column is partially cut off at the table’s right edge. |
| 390 | 3 | Left navigation label and header title are truncated. Phone column is visible but tightly cut at the right edge; later columns are outside the visible area. |
| 414 | 3 | Left navigation label is cut off. Phone numbers wrap onto three lines; later table columns are outside the visible area. |
| 430 | 3 | Navigation labels shown fit. The next table column begins at the right edge and is cut off; phone numbers wrap onto three lines. |
| 480 | 3 | A preceding navigation item is cut off at the left. Membership-status header is cut off at the table’s right edge; phone numbers wrap onto three lines. |
| 600 | 3 | Table action text is cut off at the right edge; phone numbers wrap onto three lines. |
| 640 | 3 | Navigation is cut off at both ends, including the selected tab. Table action text is cut off at the right edge; phone numbers wrap onto three lines. |
| 768 | 3 | Table columns and actions fit. Search placeholder is visibly truncated by the narrow field; phone numbers wrap onto three lines. |
| 820 | 3 | Table columns and actions fit. Search placeholder is truncated; phone numbers wrap onto two lines. |
| 1024 | 2 | Table and navigation fit. The first summary card wraps “14 Jiwa” onto two lines; its status also wraps. |
| 1180 | 2 | No obvious clipping or overlap in the captured content. Reload button wraps onto a second line. |
| 1280 | 2 | No obvious clipping or overlap in the captured content. |
| 1366 | 2 | No obvious clipping or overlap in the captured content. |
| 1440 | 2 | No obvious clipping or overlap in the captured content. |

**Overlap:** I did not see text or controls overlapping in these captures. The narrow-width table and navigation cutoffs are visible; whether they are intentional scrollable overflow or inaccessible clipping requires an interactive check.

## presensi

Opened **all 37 PNGs** using image-capable read: three each at 360–600 px and two each at 640–1440 px. **Uninspected: 0.** No files were edited.

The images show portions of a vertically extended page; content cut at the top or bottom of an individual image continues in the adjacent crop. The screenshots alone cannot establish whether horizontally cut-off content is reachable by scrolling.

| Width | Opened | Findings |
|---:|---:|---|
| 360 | 3 | Navigation continues beyond the right edge. Attendance notes are cut off at the card edge; guest phone numbers are also cut off, and the follow-up column is not visible. Header title is ellipsized. |
| 375 | 3 | Navigation continues beyond the right edge. Attendance notes end at the card edge; guest phone numbers fit, but the follow-up column is not visible. Header title is ellipsized. |
| 390 | 3 | Navigation continues beyond the right edge. Attendance notes are cut off; guest follow-up column is not visible. Header title is ellipsized. |
| 414 | 3 | Navigation continues beyond the right edge. Attendance notes reach and are cut at the card edge; guest follow-up column is partially visible at the right. |
| 430 | 3 | Navigation continues beyond the right edge. Attendance notes fit in the visible card; guest follow-up header is cut at the right edge, though its indicators are visible. |
| 480 | 3 | Visible attendance and guest table contents fit; no obvious clipping or overlap. |
| 600 | 3 | Navigation continues beyond the right edge. Visible tables fit; no obvious overlap. |
| 640 | 2 | Visible tables and controls fit; no obvious clipping or overlap. Class/filter controls wrap. |
| 768 | 2 | Visible tables and controls fit; no obvious clipping or overlap. Hero text and actions wrap into multiple lines. |
| 820 | 2 | Visible tables and controls fit; no obvious clipping or overlap. |
| 1024 | 2 | Visible tables and controls fit; no obvious clipping or overlap. |
| 1180 | 2 | Visible tables and controls fit; no obvious clipping or overlap. |
| 1280 | 2 | Visible tables and controls fit; no obvious clipping or overlap. |
| 1366 | 2 | Visible tables and controls fit; no obvious clipping or overlap. |
| 1440 | 2 | Visible tables and controls fit; no obvious clipping or overlap. |

**Scrolling versus clipping:** The narrow screenshots demonstrate content outside the visible horizontal area, not whether it is permanently clipped or available through horizontal scrolling. No interaction was performed. I saw no clear element-on-element overlap in the supplied images.

## doa

## Inspection result

**59 original PNG files opened across all 15 directories; none uninspected.** The image reader scaled or converted some images for display, although the source files opened were the original PNGs. No files were edited.

| Width | Opened | Findings |
|---:|---:|---|
| 360 | 5 | Single-column content wraps; header name is ellipsized. Navigation items are cut off at the horizontal edges. No content overlap apparent. |
| 375 | 5 | Single column; header name ellipsized and navigation cut at edges. No content overlap apparent. |
| 390 | 5 | Single column; header name ellipsized and navigation cut at edges. No content overlap apparent. |
| 414 | 5 | Single column; navigation cut at edges. No content overlap apparent. Final crop is blank footer-area space. |
| 430 | 4 | Single column; navigation cut at edges. No content overlap apparent. |
| 480 | 4 | Single column; navigation cut at the left edge. No content overlap apparent. |
| 600 | 4 | Single column; navigation cut at the left edge. No content overlap apparent. |
| 640 | 4 | Single column; navigation cut at both edges. No content overlap apparent. |
| 768 | 4 | Stream cards side by side; remaining main content stacked. Navigation cut at the right edge. No content overlap apparent. |
| 820 | 4 | Stream cards side by side; remaining main content stacked. Navigation cut at the left edge. No content overlap apparent. |
| 1024 | 3 | Two-column main layout. Filter controls wrap; no obvious unintended clipping or overlap. |
| 1180 | 3 | Two-column main layout. Clear button wraps to another filter row; no obvious unintended clipping or overlap. |
| 1280 | 3 | Two-column main layout; header subtitle is ellipsized. No obvious overlap. |
| 1366 | 3 | Two-column main layout; header subtitle is ellipsized. No obvious overlap. |
| 1440 | 3 | Two-column main layout; header subtitle is ellipsized. No obvious overlap. |

**Clipping versus scrolling:** The narrow-width navigation visibly extends beyond the captured horizontal area, but static PNGs cannot establish whether it is horizontally scrollable or inaccessible due to clipping. Likewise, the crops show successive vertical portions of the page; content cut at a crop boundary is not, by itself, evidence of a page-layout defect. No scrolling interaction was tested.

## pastoral

## Inspection

Opened **49 of 49 PNGs** with the image-capable reader across all 15 directories. **Uninspected: 0.** The reader enlarged the two short footer images at 1024 and 1180 for display; the original PNG files were opened, not substituted images. No files were edited.

| Width | Opened | Findings |
|---:|---:|---|
| 360 | 4 | Header name is ellipsized. The visit-log table is cut off at the right and its last visible row at the bottom; the counseling list also ends mid-row. |
| 375 | 4 | Header name is ellipsized. Visit-log text is cut off at the right and the last visible row at the bottom; the counseling list ends mid-row. |
| 390 | 4 | Next navigation item is cut off at the right. Visit-log text is cut off at the right and a row at the bottom. |
| 414 | 4 | Next navigation item is cut off at the right. Visit-log summary extends beyond the right edge and a row is cut off at the bottom. |
| 430 | 4 | Next navigation item is cut off at the right. Visit-log content reaches the right edge and a row is cut off at the bottom. |
| 480 | 4 | Navigation and visit-log status column are cut off at the right; a visit-log row is cut off at the bottom. |
| 600 | 4 | A navigation item is cut off at the right. The visible visit-log columns and final row fit. |
| 640 | 3 | Two-column metric cards; visible visit-log columns fit. A later table row is cut off at the bottom. |
| 768 | 3 | Navigation item is cut off at the right. Visit-log columns fit; a later row is cut off at the bottom. |
| 820 | 3 | Navigation items are cut off at both ends. Visit-log columns fit; a later row is cut off at the bottom. |
| 1024 | 3 | Two-column content layout. Visit-log status is close to the right edge, and a row is cut off at the bottom. |
| 1180 | 3 | Two-column content layout. Visible table columns fit; the table ends after a visible row. |
| 1280 | 2 | Four metric cards across. Header subtitle is ellipsized; visit-log columns fit, with a later row cut off at the bottom. |
| 1366 | 2 | Header subtitle is ellipsized; visit-log columns fit, with a later row cut off at the bottom. |
| 1440 | 2 | Header subtitle is ellipsized; visit-log columns fit, with a later row cut off at the bottom. |

**Clipping versus scrolling:** The right-edge and container-bottom cutoffs above are visible in the stills. They do **not** establish whether the hidden content is inaccessible or reachable by horizontal or internal scrolling; that would require interaction. Cuts at the boundaries between numbered PNGs are image-slice boundaries, not necessarily page defects. The multiple vertical slices show content continuing down the page.

**Overlap:** I did not see text or controls visibly overlapping in the inspected images.

## roster

Inspected **47 of 47 PNGs** using image-capable reads across all 15 widths. **Uninspected: 0.** Some images were displayed scaled by the reader; the original PNGs were opened individually.

| Width | Opened | Findings |
|---:|---:|---|
| 360 | 4 | Header name is ellipsized; left edge of the navigation shows only the end of a label. Summary badges wrap onto separate lines. Main cards fit; no visible overlap. |
| 375 | 4 | Header name is ellipsized; navigation begins with a partial label. Summary badges fit side by side. No visible overlap. |
| 390 | 4 | Header name is ellipsized; navigation begins partway through a label. Main cards fit; no visible overlap. |
| 414 | 4 | Header name fits; navigation begins partway through a label. Main cards fit; no visible overlap. |
| 430 | 4 | Navigation begins partway through a label. Main cards fit; no visible overlap. |
| 480 | 4 | All three displayed navigation labels fit. Main content is stacked; no visible clipping or overlap. |
| 600 | 4 | Navigation and summary controls fit. Main content is stacked; no visible clipping or overlap. |
| 640 | 3 | Header subtitle is ellipsized. Assignment status badges move beside the names; no visible overlap. |
| 768 | 3 | Header and stacked content fit; no visible clipping or overlap. |
| 820 | 3 | Header and stacked content fit; no visible clipping or overlap. |
| 1024 | 2 | Two-column content fits. The photo-card caption wraps onto a second line; no visible overlap or clipping. |
| 1180 | 2 | Two-column content fits; no visible clipping or overlap. |
| 1280 | 2 | Header subtitle is ellipsized; two-column content fits without visible overlap. |
| 1366 | 2 | Header subtitle is ellipsized; two-column content fits without visible overlap. |
| 1440 | 2 | Header subtitle is ellipsized; two-column content fits without visible overlap. |

**Clipping versus scrolling:** At 360–430, the leftmost navigation label is visibly cut off in the captured position. The images alone do not establish whether it can be reached by horizontal scrolling or is permanently clipped. Content cut at the top or bottom of an individual PNG continues in adjacent captures; that is a crop boundary, not evidence of page clipping. The sequence shows content extending vertically, but does not itself test scrolling behavior.

No files were edited.
