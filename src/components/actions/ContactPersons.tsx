import type { ComponentProps } from 'react';

import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';

import ContactPerson from './ContactPerson';

const SectionHeader = styled.h3`
  font-size: ${(props) => props.theme.fontSizeBase};
  margin: 0;
`;

const ContactList = styled.ul`
  margin-top: 2em;
  list-style: none;
  padding: 0;
`;

const Note = styled.div`
  color: ${(props) => props.theme.themeColors.dark};
`;

type ContactPersonsProps = {
  persons: ComponentProps<typeof ContactPerson>['person'][];
};

function ContactPersons(props: ContactPersonsProps) {
  const { persons } = props;
  const t = useTranslations();

  return (
    <>
      <SectionHeader>{t('contact-persons')}</SectionHeader>
      <ContactList>
        {persons.length !== 0 ? (
          persons.map((person, index) => (
            <li key={person.id}>
              <ContactPerson person={person} leader={index === 0} />
            </li>
          ))
        ) : (
          <Note>{t('contact-persons-missing')}</Note>
        )}
      </ContactList>
    </>
  );
}

export default ContactPersons;
