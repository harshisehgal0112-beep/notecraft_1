import type { SampleDataset } from '../types/study';

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'bio-photosynthesis',
    subject: 'Biology',
    title: 'Photosynthesis & Light-Dependent Reactions',
    coverImage: '/src/assets/images/sample_biology_cover_1795688284888.jpg',
    accentTheme: 'emerald',
    sourceText: `Photosynthesis is the biochemical process by which photoautotrophs—including plants, algae, and cyanobacteria—convert solar energy into chemical energy stored in organic carbohydrates. In eukaryotic plant cells, photosynthesis occurs entirely within specialized organelles called chloroplasts. Each chloroplast contains an internal membrane system of flattened, disc-shaped sacs known as thylakoids, which are stacked into columns called grana and surrounded by a dense fluid matrix called the stroma.

The overall balanced chemical equation for oxygenic photosynthesis is:
6 CO2 + 6 H2O + light energy -> C6H12O6 + 6 O2

Photosynthesis is divided into two tightly coupled stages: the light-dependent reactions (occurring in the thylakoid membranes) and the Calvin cycle, also known as the light-independent reactions (occurring in the stroma).

1. Light Absorption and Photosystems
Thylakoid membranes house multi-protein complexes called photosystems, each consisting of a light-harvesting antenna complex and a reaction center containing specialized chlorophyll a molecules. Photosystem II (PSII) has a reaction-center chlorophyll pair designated P680 (absorbing maximally at 680 nm), whereas Photosystem I (PSI) contains P700 (absorbing maximally at 700 nm). Although PSII acts first in linear electron flow, it was named second because PSI was discovered earlier.

2. Photolysis of Water and Oxygen Release
When a photon strikes antenna pigments in PSII, resonance energy transfers to P680, exciting an electron to a higher energy state (P680*). The primary electron acceptor captures this energized electron, leaving P680+ as a powerful biological oxidizing agent. To replenish its lost electrons, an oxygen-evolving complex splits water molecules (photolysis):
2 H2O -> 4 H+ + 4 e- + O2
The released electrons reduce P680+ back to P680, the protons accumulate inside the thylakoid lumen, and molecular oxygen (O2) diffuses out as a byproduct.

3. Linear Electron Flow and the Electron Transport Chain (ETC)
From PSII's primary acceptor, photoexcited electrons travel down an electron transport chain embedded in the thylakoid membrane: plastoquinone (Pq) -> cytochrome b6f complex -> plastocyanin (Pc) -> PSI. As cytochrome b6f transfers electrons from plastoquinone to plastocyanin, it pumps protons (H+) from the stroma into the thylakoid lumen, steepening the electrochemical proton gradient (proton-motive force).

4. Photosystem I and NADP+ Reduction
Meanwhile, light energy absorbed by PSI excites P700, transferring electrons through ferredoxin (Fd) to the enzyme NADP+ reductase. NADP+ reductase catalyzes the reduction of NADP+ into NADPH using two electrons and one stromal proton (NADP+ + 2 e- + H+ -> NADPH). Unlike PSII, PSI's oxidized P700+ is replenished by electrons arriving via plastocyanin from the ETC.

5. Chemiosmosis and Photophosphorylation
The high concentration of H+ inside the thylakoid lumen (creating a low luminal pH of ~5 compared to ~8 in the stroma) drives protons back into the stroma through ATP synthase, a transmembrane rotor enzyme. This passive diffusion down the electrochemical gradient—chemiosmosis—powers the phosphorylation of ADP + Pi into ATP (photophosphorylation). Together, the ATP and NADPH synthesized during the light-dependent reactions supply the chemical energy and reducing power needed to fix carbon dioxide into sugars during the Calvin cycle.

Cyclic Electron Flow Note: Under conditions where ATP demand exceeds NADPH demand, electrons from ferredoxin can cycle back to the cytochrome b6f complex instead of reducing NADP+. This cyclic electron flow produces ATP via chemiosmosis without generating NADPH or releasing O2.`,
  },
  {
    id: 'history-industrial-rev',
    subject: 'History',
    title: 'Causes and Impact of the Industrial Revolution',
    coverImage: '/src/assets/images/sample_history_cover_1795688285024.jpg',
    accentTheme: 'amber',
    sourceText: `The Industrial Revolution (roughly 1760 to 1840 in its First Phase) marked a decisive structural transformation from agrarian, handicraft-based economies to mechanized, factory-centered industrial production. Originating in Great Britain before spreading across continental Europe, North America, and Japan, it reshaped labor, demography, global trade, and the environment.

Why Britain Industrialized First
Historians identify a convergence of geographic, economic, and institutional factors in eighteenth-century Britain:
- Agricultural Revolution & Enclosure: Crop rotation (such as Charles Townshend's four-field system using turnips and clover), selective livestock breeding, and Parliament's Enclosure Acts consolidated small peasant strips into large commercial farms. Agricultural productivity surged, feeding a growing population while displacing landless rural laborers who migrated to towns seeking wage work.
- Natural Resources & Geography: Britain possessed abundant, shallow deposits of coal and iron ore located close to navigable rivers and natural harbors. Unlike continental rivals, Britain lacked internal customs tariffs and had an extensive canal network by the late 1700s.
- Capital, Empire, and Institutions: Profits from Atlantic maritime trade, colonial raw materials (especially raw cotton from plantations in the Americas and India), stable banking credit, and patent laws protecting mechanical inventions incentivized commercial investment.

Key Technological Breakthroughs
The textile industry served as the leading sector of early industrialization. John Kay's flying shuttle (1733) doubled weaving speed, creating a yarn bottleneck that spurred James Hargreaves's spinning jenny (1764), Richard Arkwright's water frame (1769)—which required factory-scale waterpower—and Samuel Crompton's spinning mule (1779). Edmund Cartwright's power loom (1785) completed the mechanization of cloth production.

The decisive energy breakthrough came with steam power. Thomas Newcomen built an atmospheric engine (1712) to pump water from flooded coal mines, and James Watt—backed by entrepreneur Matthew Boulton—patented a separate condenser (1769) that dramatically reduced coal consumption. Rotary-motion Watt steam engines freed factories from riverside locations, allowing mills to cluster inside urban centers. In metallurgy, Abraham Darby's use of coke (purified coal) to smelt iron and Henry Cort's puddling process produced higher-quality wrought iron for machinery, bridges, and railways. George Stephenson's Rocket (1829) inaugurated the railway age, slashing overland freight costs and synchronizing national markets.

Social, Urban, and Global Consequences
- Rapid Urbanization & Living Conditions: Cities like Manchester ("Cottonopolis"), Birmingham, and Leeds expanded explosively without sanitation, clean water, or building codes. Overcrowded tenements fostered cholera and tuberculosis outbreaks, reducing working-class life expectancy in industrial slums.
- Changing Labor Discipline & Family Structure: Factory work replaced task-oriented seasonal rhythms with strict clock time, 12-to-16-hour shifts, and machine-paced supervision. Employers heavily recruited women and children—paying them roughly one-third to one-half of adult male wages—because children could crawl beneath spinning frames and squeeze through narrow coal seams.
- Rise of New Classes & Reform Movements: Industrialization elevated an industrial bourgeoisie (factory owners and financiers) alongside an urban proletariat. Harsh conditions provoked resistance, including the Luddite machine-breaking protests (1811–1816), early trade unions, and Chartism. Parliamentary investigations eventually produced the Factory Act of 1833 (restricting child labor under age 9) and the Mines Act of 1842.
- Global Divergence: Mechanized British textiles undercut handloom weavers in regions such as Bengal, accelerating a "Great Divergence" in industrial output and geopolitical power between Western industrial nations and non-industrialized regions.`,
  },
  {
    id: 'cs-neural-networks',
    subject: 'Computer Science',
    title: 'Introduction to Neural Networks & Backpropagation',
    coverImage: '/src/assets/images/sample_cs_cover_1795688284823.jpg',
    accentTheme: 'indigo',
    sourceText: `An Artificial Neural Network (ANN) is a computational model inspired by biological nervous systems, designed to approximate complex nonlinear functions directly from data. Modern deep learning relies on multilayer perceptrons (MLPs) and specialized architectures trained through gradient-based optimization.

1. The Artificial Neuron (Perceptron Model)
A single artificial neuron receives a vector of numerical inputs x = [x1, x2, ..., xn]. Each input is multiplied by a learnable scalar weight w_i, summed together with a learnable bias term b, and passed through a nonlinear activation function f:
z = sum(w_i * x_i) + b = w^T x + b
a = f(z)

Without nonlinear activation functions, stacking multiple linear layers collapses mathematically into a single linear transformation, making it impossible to solve nonlinearly separable problems such as XOR. Common activation functions include:
- Sigmoid: sigma(z) = 1 / (1 + e^-z), mapping outputs to (0, 1). Useful for binary probability outputs, though prone to vanishing gradients in deep layers.
- ReLU (Rectified Linear Unit): ReLU(z) = max(0, z). Computationally inexpensive and mitigates vanishing gradients for positive pre-activations, though dead neurons can occur if z remains negative.
- Softmax: Converts a vector of raw logits in the output layer into a normalized probability distribution summing to 1 for multi-class classification.

2. Feedforward Network Architecture
In a feedforward neural network, neurons are organized sequentially into an input layer, one or more hidden layers, and an output layer. During the forward pass, input features propagate layer by layer through matrix multiplications and activations until the network produces a prediction y_hat.

3. Loss Functions
To measure prediction error against ground-truth labels y, a differentiable loss (cost) function L(y_hat, y) is computed:
- Mean Squared Error (MSE): L = (1/N) * sum((y_i - y_hat_i)^2), commonly used for regression tasks.
- Cross-Entropy Loss: L = -sum(y_c * log(y_hat_c)), standard for classification because it penalizes confident wrong predictions strongly and pairs cleanly with Softmax gradients.

4. Gradient Descent and Backpropagation
Training adjusts weights W and biases b to minimize loss L. Gradient descent updates each parameter in the opposite direction of the loss gradient with respect to that parameter:
w_new = w_old - eta * (dL / dw)
where eta (learning rate) is a hyperparameter controlling step size. If eta is too large, training oscillates or diverges; if eta is too small, convergence is slow.

Backpropagation is the efficient dynamic-programming algorithm used to compute dL / dW and dL / db for every layer in a single backward sweep using the multivariable chain rule of calculus. Starting at the output layer, the algorithm computes the error signal delta^(L) = dL / dz^(L), then propagates this error backward through earlier layers:
delta^(l) = ((W^(l+1))^T * delta^(l+1)) elementwise_multiply f'(z^(l))
Once delta^(l) is known for layer l, parameter gradients follow immediately:
dL / dW^(l) = delta^(l) * (a^(l-1))^T
dL / db^(l) = delta^(l)

5. Practical Generalization Challenges
Because deep networks possess millions of parameters, they risk overfitting—memorizing training noise rather than learning generalizable patterns (manifesting as low training loss but high validation loss). Standard regularization techniques include L2 weight decay, Dropout (randomly zeroing a fraction of hidden activations during training), and Early Stopping based on validation loss. In practice, Mini-Batch Stochastic Gradient Descent (SGD) or adaptive optimizers like Adam compute gradients over small batches (e.g., 32 to 256 samples) to balance gradient stability with hardware parallelism.`,
  },
];
