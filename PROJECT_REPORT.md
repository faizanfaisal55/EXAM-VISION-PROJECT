# ExamVision — Project Report
**Computer Vision-Based Automated Answer Sheet Evaluation System**  
Course: Computer Vision | Capital University of Science and Technology (CUST)  
Student: Muhammad Faizan | Registration: BAI241026

## 1. Abstract
ExamVision is a local computer vision application that evaluates standardized MCQ answer sheets using Optical Mark Recognition (OMR). A teacher uploads a filled answer-key image or a structured CSV/TXT key and prints a generated template. The application registers the photographed sheet, measures the darkness of each answer bubble, compares detected answers with the key and generates graded outputs with a visual inspection panel. The approach uses traditional image processing rather than a trained deep learning model. It reduces manual counting while preserving instructor review for uncertain marks.

## 2. Problem and objectives
Manually checking MCQ sheets can take time and cause counting errors. Camera images add perspective distortion, uneven lighting and rotation. Objectives:
- Generate configurable answer sheets (5–50 questions, 4 or 5 choices).
- Normalize camera images using four printed registration markers.
- Detect marked, blank, multiple and uncertain bubbles with explainable rules.
- Calculate correct/incorrect responses, marks, percentage and question performance.
- Provide review controls, batch processing, printable result and CSV export.

## 3. Scope
Only ExamVision-generated templates are supported. The system evaluates objective MCQs, not descriptive answers or free-form papers. Student metadata is entered manually. This design deliberately keeps the project feasible and directly aligned with a CV course.

## 4. Architecture
```
Teacher → Uploaded answer key + sheet designer → Printed OMR template
                                              ↓
                                         Captured image
                                              ↓
                                 Local Python HTTP service
                                              ↓
                Grayscale → Blur → Threshold → Contour detection
                                              ↓
                       Marker registration → Homography correction
                                              ↓
                     Template validation → Bubble fill measurement
                                              ↓
                     Answer comparison → Score and visual overlays
                                              ↓
               Review interface → Browser-local history → CSV/print
```

## 5. Computer vision methodology
### Grayscale and filtering
Convert BGR pixels to a single-channel luminance image. Apply a 5×5 Gaussian kernel to suppress noise and stabilize contours.

### Adaptive thresholding
A local Gaussian-weighted neighborhood threshold separates dark printed features from surrounding paper. Inverse binary threshold represents dark features as white foreground.

### Contour detection and marker filtering
Find external contours. Filter by bounding-box aspect ratio, area, contour fill ratio and interior darkness. Among the surviving candidates select a convex quadrilateral with a large area and reasonably similar marker sizes.

### Perspective transformation
Order the four detected marker centers around their centroid and calculate a 3×3 homography H with OpenCV. Pixel coordinates satisfy [x',y',w']ᵀ = H[x,y,1]ᵀ; normalized coordinates = (x'/w', y'/w'). Warp into the 1000×1400 canonical sheet. Try four rotations and use a printed binary layout code plus expected bubble-ring contrast to validate orientation and configuration.

### Optical mark recognition
Each question has a known position on the registered sheet. Let P be paper brightness estimated from a surrounding annulus and I be the mean grayscale value inside the bubble disk. The local fill density is:
```
density = clip((P - I) / P, 0, 1)
```
A default threshold T=0.44 separates strong marks from empty bubbles. Values in [T−0.12,T) are borderline. One strong mark without competing borderline marks is an answer; two or more strong marks are multiple selections; borderline marks trigger review; no marks indicate a blank response. The teacher can adjust the threshold before grading and override ambiguous responses afterward.

### Evaluation
Score = correct × marks_per_correct − incorrect × wrong_penalty.
Percentage = 100 × score / maximum_possible_marks.
Blank, multiple and uncertain responses default to zero. A teacher can review individual results.

## 6. Requirements
Python 3.10+, OpenCV, NumPy, Pillow and a browser. Standard laptop CPU; no GPU or external API. Camera or scanner needed for physical answer sheets.

## 7. Testing
The automated tests include exact demo grading, a 90-degree rotation, simulated perspective warp and blur, a 50-question five-option sheet, blank sheet, negative marking, rejection of invalid inputs and a mismatched layout. The HTTP tests verify dashboard routing, demo grading, template generation and invalid input rejection. The demo produces 16 correct, 2 incorrect, 1 blank, 1 multiple, score 16/20. Synthetic tests demonstrate correctness under the tested conditions only, not real-world accuracy.

Suggested physical evaluation: print several sheet configurations, capture with two different phones, vary angles and lighting, manually label all answers, and compare predicted states with ground truth. Calculate bubble classification accuracy = correctly recognized responses / total responses. Record false positives, false negatives, rejected sheets and manual-review rate.

## 8. Future improvements
Automatic student-ID recognition, PDF scan ingestion, secure multi-user database, randomized answer versions, improved shadow handling and calibrated confidence, validation against a large printed-sheet dataset.

## 9. Viva guide (Roman Urdu)
- OMR kya hai? Optical Mark Recognition — filled bubbles ko image se identify karna.
- Grayscale kyun? Color information remove karke intensity par focus karna.
- Gaussian blur kyun? Noise kam karna takay contour detection stable ho.
- Adaptive threshold kyun? Different lighting mein local threshold se dark aur light regions separate karna.
- Contour kya hai? Connected shape ki boundary; black corner markers locate karte hain.
- Homography kya hai? Chaar points ki correspondence se tilted sheet ko seedha karna.
- Bubble ka answer kesay detect hota hai? Bubble ke andar aur bahar ki intensity compare karke fill density nikalte hain.
- Multiple marks? Do ya zyada strong marks hon to zero aur review flag.
- Training kyun nahi? Template geometry aur classical CV rules known hain; learned model ki zaroorat nahi.
- Limitation? Template-specific hai, cut-off corners aur severe blur mein rescan karna hota hai.

## 10. Conclusion
ExamVision integrates a clear classical-CV pipeline with a usable assessment workflow. The interactive output makes the project suitable for a live demonstration while keeping limitations and manual verification explicit.


## Update: official key upload and classroom batch evaluation
The current interface reads a marked answer key via OMR or a structured CSV/TXT key, rejects ambiguous entries, and locks evaluation until a valid key is uploaded. Up to 100 student sheets can be queued; images are processed sequentially, with progress, per-student review, local result storage and batch CSV export. Browser validation of 50 generated sheets matched every expected score. The hosted edition uses OpenCV.js, while the localhost Python server runs the equivalent Python/OpenCV algorithm.
