"""
Generate a synthetic but realistic research paper PDF for E2E testing.
Uses pure-python pypdf + reportlab so no LaTeX is needed.
"""
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.enums import TA_JUSTIFY

PATH = "/tmp/sample_paper.pdf"

styles = getSampleStyleSheet()
title  = ParagraphStyle("title",  parent=styles["Title"],  fontSize=16, spaceAfter=12)
heading = ParagraphStyle("heading", parent=styles["Heading1"], fontSize=12, spaceBefore=12, spaceAfter=6)
body   = ParagraphStyle("body",   parent=styles["BodyText"], fontSize=10,
                        leading=13, alignment=TA_JUSTIFY)

doc = SimpleDocTemplate(PATH, pagesize=LETTER,
                        leftMargin=0.9*inch, rightMargin=0.9*inch,
                        topMargin=0.9*inch, bottomMargin=0.9*inch)

story = []

# Title
story.append(Paragraph("A Lightweight Transformer for Edge Inference on Resource-Constrained Devices", title))
story.append(Paragraph("Anonymous Authors · Department of Computer Science", body))
story.append(Spacer(1, 18))

# Abstract
story.append(Paragraph("Abstract", heading))
story.append(Paragraph(
    "Deploying transformer-based language models on edge devices remains challenging because of the "
    "memory and compute requirements of standard self-attention. In this paper we propose EdgeFormer, "
    "a lightweight transformer variant that combines linear attention with depth-wise separable "
    "convolutions to achieve a 4.2x reduction in parameter count and a 3.1x speedup in inference "
    "latency on ARM-class hardware, while incurring only a 1.8 percentage point drop in accuracy on "
    "GLUE relative to a comparably trained BERT-base baseline. Experiments across three benchmark "
    "tasks demonstrate that EdgeFormer is a viable substitute for full-attention transformers in "
    "settings where memory budget is the binding constraint.", body))

# Introduction
story.append(Paragraph("1. Introduction", heading))
story.append(Paragraph(
    "The rapid expansion of transformer-based natural language processing has been accompanied by "
    "an equally rapid escalation in the resource requirements of state-of-the-art models. While "
    "this trend has been productive in the cloud setting, where compute is abundant, it has "
    "increasingly excluded important deployment scenarios: mobile assistants, in-vehicle voice "
    "interfaces, and low-power IoT devices that cannot accommodate models exceeding tens of megabytes. "
    "Several lines of work have addressed this exclusion, including knowledge distillation, "
    "quantisation, and architectural modifications. We focus on the third category.", body))
story.append(Paragraph(
    "This paper makes three contributions. First, we introduce EdgeFormer, a transformer variant "
    "designed specifically for edge deployment. Second, we conduct an empirical evaluation across "
    "three NLP tasks and four hardware targets, showing that EdgeFormer achieves Pareto-dominant "
    "trade-offs between accuracy and latency in the resource-constrained regime. Third, we release "
    "our implementation and trained checkpoints to support reproducibility.", body))

# Related Work
story.append(Paragraph("2. Related Work", heading))
story.append(Paragraph(
    "Prior work on efficient transformers can be grouped into three categories. Sparse attention "
    "methods such as Longformer and BigBird reduce the quadratic cost of self-attention by "
    "restricting each query to attend over a structured subset of keys. Linear attention methods, "
    "including Performer and Linear Transformer, approximate the softmax kernel with a feature map "
    "that yields linear-time computation. Structural pruning approaches eliminate redundant heads "
    "and layers post-hoc. EdgeFormer draws on the linear-attention tradition while combining it "
    "with depth-wise separable convolutions inspired by MobileNet.", body))

# Methodology
story.append(Paragraph("3. Methodology", heading))
story.append(Paragraph(
    "EdgeFormer replaces the multi-head self-attention block of a standard transformer with a "
    "two-stage module: a linear-attention computation operating in O(n d^2) time, followed by a "
    "depth-wise separable convolution that captures local positional structure. The feed-forward "
    "block is unchanged. We train EdgeFormer using masked language modelling on the same corpus as "
    "BERT-base (BookCorpus and English Wikipedia), with a peak learning rate of 1e-4 and a batch "
    "size of 256 on 8 A100 GPUs for 200,000 steps.", body))
story.append(Paragraph(
    "For downstream evaluation we fine-tune EdgeFormer on three tasks from the GLUE benchmark: SST-2 "
    "(sentiment analysis), MNLI (natural language inference), and STS-B (semantic textual similarity). "
    "Hyperparameters are selected by grid search over learning rate and batch size on the development "
    "set; final numbers are reported on the official test sets.", body))

# Results
story.append(Paragraph("4. Results", heading))
story.append(Paragraph(
    "EdgeFormer achieves an average GLUE score of 81.3, compared to 83.1 for BERT-base, a 1.8 "
    "percentage point gap. The model has 26 million parameters versus 110 million for BERT-base, a "
    "4.2x reduction. On a Raspberry Pi 4 inference benchmark, EdgeFormer processes a 128-token "
    "sequence in 71 ms, compared to 220 ms for BERT-base, a 3.1x speedup. Memory usage at inference "
    "is 87 MB for EdgeFormer versus 412 MB for BERT-base.", body))

# Discussion
story.append(Paragraph("5. Discussion", heading))
story.append(Paragraph(
    "The accuracy gap of 1.8 points is small but consistent across tasks, suggesting that the "
    "linear-attention approximation incurs a uniform cost rather than catastrophically failing on a "
    "subset of inputs. The depth-wise separable convolution component contributes meaningfully: an "
    "ablation removing it costs an additional 2.4 GLUE points. We believe EdgeFormer represents a "
    "useful operating point for practitioners constrained to deploy on devices with under 100 MB of "
    "available memory.", body))

# Conclusion
story.append(Paragraph("6. Conclusion", heading))
story.append(Paragraph(
    "We presented EdgeFormer, a lightweight transformer for edge inference, and demonstrated that it "
    "achieves substantial efficiency gains with modest accuracy degradation. Future work will "
    "explore quantisation-aware training and integration with model-pruning techniques to push the "
    "operating point further toward the resource-constrained extreme.", body))

# References (not used by the analyzer, but realistic)
story.append(Paragraph("References", heading))
for i, ref in enumerate([
    "Vaswani et al. (2017). Attention Is All You Need. NeurIPS 30.",
    "Devlin et al. (2019). BERT: Pre-training of Deep Bidirectional Transformers. NAACL.",
    "Choromanski et al. (2021). Rethinking Attention with Performers. ICLR.",
    "Howard et al. (2017). MobileNets. arXiv:1704.04861.",
], 1):
    story.append(Paragraph(f"[{i}] {ref}", body))

doc.build(story)
print(f"Wrote {PATH}")
