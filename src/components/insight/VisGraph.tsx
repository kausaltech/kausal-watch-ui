import React from 'react';
import Head from 'next/head';

import { Container, Row } from '@/components/common/layout/LayoutGrid';
import type { CytoGraphOwnProps } from './CytoGraph';

type VisGraphProps = Pick<CytoGraphOwnProps, 'nodes' | 'edges'>;

type VisNode = {
  id: string;
  label: string;
  font: { face: string };
  borderWidth: number;
  shape?: string;
  color?: string;
};

type VisEdge = {
  id: string;
  from: string;
  to: string;
  arrows: string;
  width?: number;
  color: { color?: string };
  label?: string;
  font: { size: number; align: string; strokeWidth: number; bold: boolean };
};

// The legacy script provides vis as a browser global.
interface VisDataSet<T> {
  get(): T[];
}

declare const vis: {
  DataSet: new <T>(items: T[]) => VisDataSet<T>;
  Network: new (
    container: HTMLElement,
    data: { nodes: VisDataSet<VisNode>; edges: VisDataSet<VisEdge> },
    options: { layout: { hierarchical: { sortMethod: string; enabled: boolean } } }
  ) => { destroy(): void };
};

/* eslint-disable @next/next/no-sync-scripts -- This legacy component requires the global before componentDidMount. */

function wordWrap(inputStr: string, maxWidth: number) {
  const newLineStr = '\n';
  let done = false;
  let res = '';
  let str = inputStr;

  function testWhite(x: string) {
    const white = new RegExp(/^\s$/);
    return white.test(x.charAt(0));
  }

  do {
    let found = false;
    // Inserts new line at first whitespace of the line
    for (let i = maxWidth - 1; i >= 0; i -= 1) {
      if (testWhite(str.charAt(i))) {
        res += [str.slice(0, i), newLineStr].join('');
        str = str.slice(i + 1);
        found = true;
        break;
      }
    }
    // Inserts new line at maxWidth position, the word is too long to wrap
    if (!found) {
      res += [str.slice(0, maxWidth), newLineStr].join('');
      str = str.slice(maxWidth);
    }

    if (str.length < maxWidth) done = true;
  } while (!done);

  return res + str;
}

class VisGraph extends React.Component<VisGraphProps> {
  private readonly visRef = React.createRef<HTMLDivElement>();
  network?: InstanceType<typeof vis.Network>;

  componentDidMount() {
    if (!this.props.nodes) {
      return;
    }
    this.renderNetwork();
  }

  componentDidUpdate() {
    if (!this.props.nodes) {
      return;
    }
    this.renderNetwork();
  }

  renderNetwork() {
    const visNode = this.visRef.current;
    if (!visNode) return;
    const { nodes, edges } = this.props;
    const nodesOut: VisNode[] = [];
    const edgesOut: VisEdge[] = [];

    nodes.forEach((node) => {
      const out: VisNode = {
        label: wordWrap(node.name, 40),
        id: node.id,
        font: { face: 'HelsinkiGrotesk' },
        borderWidth: 0,
      };
      switch (node.type) {
        case 'action':
          out.shape = 'hexagon';
          out.color = '#009246';
          break;
        case 'indicator':
          switch (node.indicator_level) {
            case 'operational':
              out.shape = 'box';
              out.color = '#00d7a7';
              break;
            case 'tactical':
              out.shape = 'box';
              out.color = '#9fc9eb';
              break;
            case 'strategic':
              out.shape = 'diamond';
              out.color = '#0072c6';
              break;
            default:
              break;
          }
          break;
        default:
          break;
      }
      nodesOut.push(out);
    });
    edges.forEach((edge) => {
      const out: VisEdge = {
        arrows: 'to',
        id: edge.id,
        from: edge.from,
        to: edge.to,
        color: {},
        font: { size: 24, align: 'horizontal', strokeWidth: 4, bold: true },
      };

      if (edge.confidence_level === 'high') {
        out.width = 4;
      } else if (edge.confidence_level === 'medium') {
        out.width = 2;
      }

      switch (edge.effect_type) {
        case 'increases':
          out.color.color = '#009246';
          out.label = '+';
          break;
        case 'decreases':
          out.color.color = '#bd2719';
          out.label = '–';
          break;
        case 'part_of':
          out.color.color = 'grey';
          break;
        default:
          break;
      }
      edgesOut.push(out);
    });

    // provide the data in the vis format
    const visData = {
      nodes: new vis.DataSet(nodesOut),
      edges: new vis.DataSet(edgesOut),
    };
    const options = {
      layout: {
        hierarchical: {
          sortMethod: 'directed',
          enabled: false,
        },
      },
    };

    this.network = new vis.Network(visNode, visData, options);
  }

  render() {
    return (
      <Container style={{ paddingBottom: 3150 }}>
        <Head>
          <link
            rel="stylesheet"
            href="https://cdnjs.cloudflare.com/ajax/libs/vis/4.21.0/vis.min.css"
            integrity="sha256-iq5ygGJ7021Pi7H5S+QAUXCPUfaBzfqeplbg/KlEssg="
            crossOrigin="anonymous"
          />
          <script
            // The legacy global must exist before componentDidMount constructs the network.
            src="https://cdnjs.cloudflare.com/ajax/libs/vis/4.21.0/vis.js"
            integrity="sha256-ff7iz7mLH5QJA9IUC44b+sqjMi7c2aTR9YO2DSzAGZo="
            crossOrigin="anonymous"
          />
        </Head>
        <Row>
          <div ref={this.visRef} style={{ height: 800, width: '100%' }} />
        </Row>
      </Container>
    );
  }
}

export default VisGraph;
