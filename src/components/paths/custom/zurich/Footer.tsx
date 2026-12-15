import styled from '@emotion/styled';

import ZurichFooter from '@common/components/ZurichFooter';

const FooterContainer = styled.div`
  padding-top: 120px;
`;

export default function Footer() {
  return (
    <FooterContainer>
      <ZurichFooter />
    </FooterContainer>
  );
}
